import express from "express";
import axios from "axios";
import bodyParser from "body-parser";
import fs from "fs";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());

const PORT = process.env.PORT || 3000;

// Charger le contexte métier
const CONTEXT = fs.readFileSync("./context.txt", "utf-8");

// Route de test
app.get("/", (req, res) => {
  res.send("WhatsApp Bot is running.");
});

// Webhook Twilio WhatsApp
app.post("/webhook", async (req, res) => {
  try {
    const userMessage = req.body.Body;

    if (!userMessage) {
      return res.status(200).send("No message received");
    }

    // Appel IA via OpenRouter
    const aiResponse = await axios.post(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        model: process.env.OPENROUTER_MODEL,
        messages: [
          { role: "system", content: CONTEXT },
          { role: "user", content: userMessage }
        ],
        temperature: 0.4
      },
      {
        headers: {
          "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
          "Content-Type": "application/json"
        }
      }
    );

    const reply =
      aiResponse.data.choices?.[0]?.message?.content ||
      "Désolé, je n’ai pas compris votre demande.";

    // Réponse attendue par Twilio (XML)
    res.set("Content-Type", "text/xml");
    res.send(`
      <Response>
        <Message>${reply}</Message>
      </Response>
    `);

  } catch (error) {
    console.error("Webhook error:", error.message);

    res.set("Content-Type", "text/xml");
    res.send(`
      <Response>
        <Message>
          Une erreur est survenue. Veuillez réessayer plus tard.
        </Message>
      </Response>
    `);
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
