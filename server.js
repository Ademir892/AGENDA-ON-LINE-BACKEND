require("dotenv").config();
const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const cors = require("cors");
const twilio = require("twilio");

const app = express();
const PORT = 8080;

// Configuração Twilio
const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

// Middleware
app.use(cors());
app.use(express.json());

// Banco SQLite
const db = new sqlite3.Database("./agenda.db", (err) => {
  if (err) console.error("Erro ao abrir banco:", err.message);
  else console.log("Banco conectado!");
});

// Criação da tabela
db.run(`
  CREATE TABLE IF NOT EXISTS agendamentos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    telefone TEXT NOT NULL,
    observacao TEXT,
    data TEXT NOT NULL
  )
`);

// Criar agendamento e enviar SMS
app.post("/agendamentos", (req, res) => {
  const { nome, telefone, observacao, data } = req.body;

  if (!nome || !telefone || !data) {
    return res.status(400).json({ error: "Campos obrigatórios faltando!" });
  }

  db.run(
    "INSERT INTO agendamentos (nome, telefone, observacao, data) VALUES (?, ?, ?, ?)",
    [nome, telefone, observacao, data],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });

      // Enviar SMS via Twilio
      const mensagem = `Olá ${nome}, seu agendamento está confirmado para ${new Date(data).toLocaleString()}.`;
      client.messages
        .create({
          body: mensagem,
          from: process.env.TWILIO_PHONE_NUMBER,
          to: telefone // deve estar no formato internacional, ex: +5511999999999
        })
        .then(message => console.log("SMS enviado:", message.sid))
        .catch(err => console.error("Erro ao enviar SMS:", err));

      res.json({ id: this.lastID, nome, telefone, observacao, data });
    }
  );
});

// Listar agendamentos filtrando por período
app.get("/agendamentos", (req, res) => {
  const { inicio, fim } = req.query;

  let query = "SELECT * FROM agendamentos";
  let params = [];

  if (inicio && fim) {
    query += " WHERE data BETWEEN ? AND ?";
    params = [inicio, fim];
  }

  db.all(query, params, (err, rows) => {
    if (err) res.status(500).json({ error: err.message });
    else res.json(rows);
  });
});

// Deletar agendamento pelo ID
app.delete("/agendamentos/:id", (req, res) => {
  const { id } = req.params;

  db.run("DELETE FROM agendamentos WHERE id = ?", [id], function (err) {
    if (err) return res.status(500).json({ error: err.message });

    if (this.changes === 0) return res.status(404).json({ error: "Agendamento não encontrado!" });

    res.json({ message: "Agendamento cancelado com sucesso!" });
  });
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`🚀 Backend rodando na porta ${PORT}`);
});
