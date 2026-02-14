import express from "express";
import cors from "cors";
import { ENV } from "./env.js";
import { adminRouter } from "./adminApi.js";
import { getOrCreateConversation, updateConversation, saveMessage } from "./db.js";
import { runFlow } from "./flow.js";

const app = express();
app.use(express.json({ limit: "20mb" }));
app.use(cors());

// Admin API
app.use("/api", adminRouter);

app.get("/", (_req, res) => res.send("OK"));

// Webhook verification (GET)
app.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === ENV.WHATSAPP_VERIFY_TOKEN) {
    return res.status(200).send(challenge);
  }
  return res.sendStatus(403);
});

// Webhook receive (POST)
app.post("/webhook", async (req, res) => {
  // responde rápido para que Meta no reintente
  res.sendStatus(200);

  try {
    const payload = req.body;
    const change = payload?.entry?.[0]?.changes?.[0]?.value;
    const msg = change?.messages?.[0];
    if (!msg) return;

    const from = msg.from; // número del cliente (sin +)
    const msgId = msg.id;
    const type = msg.type;

    const convo = await getOrCreateConversation(from);
    await updateConversation(convo.id, { last_message_at: new Date() });

    let inbound = { type, waMessageId: msgId, text: null, choiceId: null, raw: msg };

    if (type === "text") {
      inbound.text = msg.text?.body || "";
    } else if (type === "interactive") {
      inbound.choiceId =
        msg.interactive?.button_reply?.id ||
        msg.interactive?.list_reply?.id ||
        null;
    }

    await saveMessage({
      conversationId: convo.id,
      direction: "in",
      waMessageId: msgId,
      type,
      text: inbound.text,
      payload: msg
    });

    await runFlow({ convo, inbound });

  } catch (e) {
    console.error("Webhook error:", e);
  }
});

app.listen(ENV.PORT, () => {
  console.log(`Server running on port ${ENV.PORT}`);
});
