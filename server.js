import express from "express";
import cors from "cors";
import twilio from "twilio";

const app = express();
app.use(cors());
app.use(express.json());

// ⚠️ Substitua pelas suas credenciais da Twilio
const client = twilio("ACCOUNT_SID", "AUTH_TOKEN");

app.post("/agendar", async (req, res) => {
  const { name, phone, time } = req.body;

  try {
    await client.messages.create({
      body: `Novo agendamento: ${name} - ${phone} - ${time}`,
      from: "+1234567890", // número Twilio
      to: "+55SEUNUMERO"   // seu número real
    });

    res.json({ message: "Agendamento confirmado!" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro ao enviar SMS" });
  }
});

app.listen(8080, () => console.log("🚀 Backend rodando na porta 8080"));
