import axios from "axios";
import { ENV } from "./env.js";

const graph = axios.create({
  baseURL: `https://graph.facebook.com/${ENV.GRAPH_API_VERSION}`,
  headers: { Authorization: `Bearer ${ENV.WHATSAPP_TOKEN}` },
  timeout: 15000
});

export async function sendText(to, text) {
  const body = {
    messaging_product: "whatsapp",
    to,
    type: "text",
    text: { body: text }
  };
  const r = await graph.post(`/${ENV.WHATSAPP_PHONE_NUMBER_ID}/messages`, body);
  return r.data;
}

export async function sendImageById(to, mediaId, caption = "") {
  const body = {
    messaging_product: "whatsapp",
    to,
    type: "image",
    image: { id: mediaId, caption }
  };
  const r = await graph.post(`/${ENV.WHATSAPP_PHONE_NUMBER_ID}/messages`, body);
  return r.data;
}

export async function sendVideoById(to, mediaId, caption = "") {
  const body = {
    messaging_product: "whatsapp",
    to,
    type: "video",
    video: { id: mediaId, caption }
  };
  const r = await graph.post(`/${ENV.WHATSAPP_PHONE_NUMBER_ID}/messages`, body);
  return r.data;
}

export async function sendDocumentById(to, mediaId, filename = "archivo.pdf", caption = "") {
  const body = {
    messaging_product: "whatsapp",
    to,
    type: "document",
    document: { id: mediaId, filename, caption }
  };
  const r = await graph.post(`/${ENV.WHATSAPP_PHONE_NUMBER_ID}/messages`, body);
  return r.data;
}

// Máximo 3 botones
export async function sendButtons(to, bodyText, buttons) {
  const body = {
    messaging_product: "whatsapp",
    to,
    type: "interactive",
    interactive: {
      type: "button",
      body: { text: bodyText },
      action: {
        buttons: buttons.slice(0, 3).map((b) => ({
          type: "reply",
          reply: { id: b.id, title: b.title }
        }))
      }
    }
  };
  const r = await graph.post(`/${ENV.WHATSAPP_PHONE_NUMBER_ID}/messages`, body);
  return r.data;
}

// List message (menú)
export async function sendList(to, bodyText, buttonText, sections) {
  const body = {
    messaging_product: "whatsapp",
    to,
    type: "interactive",
    interactive: {
      type: "list",
      body: { text: bodyText },
      action: { button: buttonText, sections }
    }
  };
  const r = await graph.post(`/${ENV.WHATSAPP_PHONE_NUMBER_ID}/messages`, body);
  return r.data;
}

export async function getMediaMeta(mediaId) {
  const r = await graph.get(`/${mediaId}`);
  return r.data; // { url, mime_type, ... }
}

export async function downloadMediaBinary(url) {
  const r = await axios.get(url, {
    headers: { Authorization: `Bearer ${ENV.WHATSAPP_TOKEN}` },
    responseType: "arraybuffer",
    timeout: 20000
  });
  return { data: r.data, contentType: r.headers["content-type"] };
}
