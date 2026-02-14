import fs from "fs";
import path from "path";
import FormData from "form-data";
import axios from "axios";
import { ENV } from "./env.js";
import { getMediaCache, upsertMediaCache } from "./db.js";

const SAFE_DAYS = 25;

function expiresAtISO() {
  const d = new Date();
  d.setDate(d.getDate() + SAFE_DAYS);
  return d.toISOString().slice(0, 19).replace("T", " "); // MySQL TIMESTAMP
}

export async function getOrUploadAsset(assetKey, absoluteFilePath, mimeType) {
  const cached = await getMediaCache(assetKey);
  if (cached && new Date(cached.expires_at).getTime() > Date.now()) {
    return cached.wa_media_id;
  }

  const form = new FormData();
  form.append("messaging_product", "whatsapp");
  form.append("file", fs.createReadStream(absoluteFilePath), {
    contentType: mimeType,
    filename: path.basename(absoluteFilePath)
  });

  const url = `https://graph.facebook.com/${ENV.GRAPH_API_VERSION}/${ENV.WHATSAPP_PHONE_NUMBER_ID}/media`;

  const r = await axios.post(url, form, {
    headers: {
      Authorization: `Bearer ${ENV.WHATSAPP_TOKEN}`,
      ...form.getHeaders()
    },
    maxBodyLength: Infinity,
    timeout: 30000
  });

  const mediaId = r.data.id;
  await upsertMediaCache({
    assetKey,
    waMediaId: mediaId,
    mimeType,
    expiresAt: expiresAtISO()
  });

  return mediaId;
}
