import express from "express";
import { ENV } from "./env.js";
import { listConversations, listMessages, updateConversation, getConversationById, saveMessage } from "./db.js";
import { sendText, getMediaMeta, downloadMediaBinary } from "./whatsapp.js";

export const adminRouter = express.Router();

adminRouter.use((req, res, next) => {
  const key = req.header("x-admin-key");
  if (key !== ENV.ADMIN_API_KEY) return res.sendStatus(401);
  next();
});

adminRouter.get("/conversations", async (_req, res) => {
  const rows = await listConversations(200);
  res.json(rows);
});

adminRouter.get("/conversations/:id/messages", async (req, res) => {
  const id = Number(req.params.id);
  const rows = await listMessages(id, 1000);
  res.json(rows);
});

adminRouter.post("/conversations/:id/send", async (req, res) => {
  const id = Number(req.params.id);
  const { text } = req.body || {};
  if (!text) return res.status(400).json({ error: "text required" });

  const convo = await getConversationById(id);
  if (!convo) return res.sendStatus(404);

  const out = await sendText(convo.wa_from, text);

  await saveMessage({
    conversationId: convo.id,
    direction: "out",
    waMessageId: out?.messages?.[0]?.id,
    type: "text",
    text,
    payload: out
  });

  res.json({ ok: true });
});

adminRouter.post("/conversations/:id/handoff", async (req, res) => {
  const id = Number(req.params.id);
  const { is_human } = req.body || {};
  await updateConversation(id, { is_human: !!is_human });
  res.json({ ok: true });
});

// Proxy media para mostrar comprobantes entrantes en el dashboard
adminRouter.get("/media/:mediaId", async (req, res) => {
  const mediaId = req.params.mediaId;
  const meta = await getMediaMeta(mediaId);
  const bin = await downloadMediaBinary(meta.url);
  res.setHeader("Content-Type", bin.contentType || "application/octet-stream");
  res.send(Buffer.from(bin.data));
});
