import mysql from "mysql2/promise";
import { ENV } from "./env.js";

const pool = mysql.createPool({
  host: ENV.MYSQL_HOST,
  port: ENV.MYSQL_PORT,
  user: ENV.MYSQL_USER,
  password: ENV.MYSQL_PASSWORD,
  database: ENV.MYSQL_DATABASE,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  ...(ENV.MYSQL_USE_SSL
    ? { ssl: { rejectUnauthorized: ENV.MYSQL_SSL_REJECT_UNAUTHORIZED } }
    : {})
});

export async function getOrCreateConversation(waFrom) {
  const [rows] = await pool.query(
    "SELECT * FROM conversations WHERE wa_from = ? LIMIT 1",
    [waFrom]
  );
  if (rows[0]) return rows[0];

  await pool.query("INSERT INTO conversations (wa_from) VALUES (?)", [waFrom]);

  const [rows2] = await pool.query(
    "SELECT * FROM conversations WHERE wa_from = ? LIMIT 1",
    [waFrom]
  );
  return rows2[0];
}

export async function updateConversation(id, patch) {
  const keys = Object.keys(patch);
  if (!keys.length) return;

  const sets = keys.map((k) => `${k} = ?`).join(", ");
  const vals = keys.map((k) => patch[k]);

  await pool.query(
    `UPDATE conversations SET ${sets}, updated_at = NOW() WHERE id = ?`,
    [...vals, id]
  );
}

export async function saveMessage({ conversationId, direction, waMessageId, type, text, payload }) {
  try {
    await pool.query(
      `INSERT INTO messages (conversation_id, direction, wa_message_id, type, text, payload)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        conversationId,
        direction,
        waMessageId || null,
        type,
        text || null,
        payload ? JSON.stringify(payload) : null
      ]
    );
  } catch (e) {
    if (e?.code === "ER_DUP_ENTRY") return; // dedupe webhook
    throw e;
  }
}

export async function listConversations(limit = 100) {
  const [rows] = await pool.query(
    `SELECT * FROM conversations
     ORDER BY last_message_at DESC, updated_at DESC
     LIMIT ?`,
    [Number(limit)]
  );
  return rows;
}

export async function listMessages(conversationId, limit = 500) {
  const [rows] = await pool.query(
    `SELECT * FROM messages
     WHERE conversation_id = ?
     ORDER BY created_at ASC
     LIMIT ?`,
    [Number(conversationId), Number(limit)]
  );
  return rows.map((r) => ({
    ...r,
    payload: r.payload ? (typeof r.payload === "string" ? JSON.parse(r.payload) : r.payload) : null
  }));
}

export async function getConversationById(id) {
  const [rows] = await pool.query(`SELECT * FROM conversations WHERE id = ? LIMIT 1`, [Number(id)]);
  return rows[0] || null;
}

export async function getMediaCache(assetKey) {
  const [rows] = await pool.query(
    "SELECT * FROM media_cache WHERE asset_key = ? LIMIT 1",
    [assetKey]
  );
  return rows[0] || null;
}

export async function upsertMediaCache({ assetKey, waMediaId, mimeType, expiresAt }) {
  await pool.query(
    `INSERT INTO media_cache (asset_key, wa_media_id, mime_type, expires_at)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       wa_media_id = VALUES(wa_media_id),
       mime_type = VALUES(mime_type),
       expires_at = VALUES(expires_at),
       created_at = NOW()`,
    [assetKey, waMediaId, mimeType || null, expiresAt]
  );
}

export { pool };
