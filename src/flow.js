import path from "path";
import { fileURLToPath } from "url";
import { sendButtons, sendText, sendImageById, sendVideoById } from "./whatsapp.js";
import { getOrUploadAsset } from "./media.js";
import { detectFAQIntent, FAQ_ANSWERS } from "./faq.js";
import { updateConversation } from "./db.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ASSETS = {
  pago: { key: "pago", file: path.join(__dirname, "../assets/pago.jpg"), mime: "image/jpeg" },
  cursos: { key: "cursos", file: path.join(__dirname, "../assets/cursos.jpg"), mime: "image/jpeg" },
  extras: { key: "extras", file: path.join(__dirname, "../assets/extras.jpg"), mime: "image/jpeg" },
  temario1: { key: "temario1", file: path.join(__dirname, "../assets/temario1.jpg"), mime: "image/jpeg" },
  temario2: { key: "temario2", file: path.join(__dirname, "../assets/temario2.jpg"), mime: "image/jpeg" },
  videoExp: { key: "video_explicativo", file: path.join(__dirname, "../assets/video_explicativo.mp4"), mime: "video/mp4" },
  videoMat: { key: "video_material", file: path.join(__dirname, "../assets/video_material.mp4"), mime: "video/mp4" }
};

function isBuySignal(textRaw) {
  const t = (textRaw || "").toLowerCase();
  return /(quiero|me lo llevo|lo quiero|si lo compro|cómo pago|como pago|pagar|deposit|transfer|oxxo)/.test(t);
}

export async function runFlow({ convo, inbound }) {
  const from = convo.wa_from;

  if (convo.is_human) return; // si tomaste control humano, bot no responde

  // FAQ global (no rompe el flujo)
  if (inbound.type === "text" && inbound.text) {
    const intent = detectFAQIntent(inbound.text);
    if (intent && FAQ_ANSWERS[intent]) {
      await sendText(from, FAQ_ANSWERS[intent]);
      // después del FAQ, re-ofrece menú por si quieren avanzar:
      await sendButtons(from, "¿Qué te muestro ahora? 👇", [
        { id: "SHOW_INCLUDES", title: "Qué incluye" },
        { id: "SHOW_PRICE", title: "Precio" },
        { id: "SHOW_HOW", title: "Cómo se usa" }
      ]);
      return;
    }
  }

  // Botones/listas
  if (inbound.type === "interactive") {
    if (!inbound.choiceId) return;
    await handleChoice(convo, inbound.choiceId);
    return;
  }

  // Si esperan comprobante y llega media, se marca para revisión (tú lo verás en panel)
  if (convo.state === "WAITING_PROOF" && ["image", "video", "document"].includes(inbound.type)) {
    await sendText(from, "¡Gracias! 🙌 Ya recibí tu comprobante. En breve te envío el material ✅");
    await updateConversation(convo.id, { state: "PAYMENT_REVIEW" });
    return;
  }

  // Estados
  if (convo.state === "NEW") {
    await sendButtons(from, "¡Hola! 😊 ¿Qué te gustaría ver primero?", [
      { id: "SHOW_INCLUDES", title: "Qué incluye" },
      { id: "SHOW_HOW", title: "Cómo se usa" },
      { id: "SHOW_PRICE", title: "Precio" }
    ]);
    await updateConversation(convo.id, { state: "MENU" });
    return;
  }

  if (convo.state === "MENU") {
    if (inbound.type === "text" && isBuySignal(inbound.text)) {
      await handleChoice(convo, "SHOW_PRICE");
      return;
    }
    await sendButtons(from, "¿Qué te muestro primero? 👇", [
      { id: "SHOW_INCLUDES", title: "Qué incluye" },
      { id: "SHOW_HOW", title: "Cómo se usa" },
      { id: "SHOW_PRICE", title: "Precio" }
    ]);
    return;
  }

  if (convo.state === "PRICE") {
    // si escriben en vez de botones
    if (inbound.type === "text" && isBuySignal(inbound.text)) {
      await handleChoice(convo, "BUY_75");
      return;
    }
    await sendButtons(from, "¿Cuál te interesa? 👇", [
      { id: "BUY_75", title: "Completo $75" },
      { id: "BUY_55", title: "Solo PDFs $55" },
      { id: "SHOW_INCLUDES", title: "Ver incluye" }
    ]);
    return;
  }

  if (convo.state === "WAITING_PROOF") {
    await sendText(from, "Cuando realices el pago, envíame aquí tu comprobante (captura) y te envío el material ✅");
    return;
  }

  // fallback
  await sendButtons(from, "Te ayudo 😊 ¿Qué necesitas?", [
    { id: "SHOW_INCLUDES", title: "Qué incluye" },
    { id: "SHOW_HOW", title: "Cómo se usa" },
    { id: "SHOW_PRICE", title: "Precio" }
  ]);
}

async function handleChoice(convo, choiceId) {
  const from = convo.wa_from;

  if (choiceId === "SHOW_INCLUDES") {
    const cursosId = await getOrUploadAsset(ASSETS.cursos.key, ASSETS.cursos.file, ASSETS.cursos.mime);
    await sendImageById(from, cursosId, "Incluye 2 cursos en video 🎁");

    const extrasId = await getOrUploadAsset(ASSETS.extras.key, ASSETS.extras.file, ASSETS.extras.mime);
    await sendImageById(from, extrasId, "Plantillas extra de regalo ✨");

    const videoMatId = await getOrUploadAsset(ASSETS.videoMat.key, ASSETS.videoMat.file, ASSETS.videoMat.mime);
    await sendVideoById(from, videoMatId, "Así se ve el material por dentro 👀");

    await sendButtons(from, "¿Quieres ver temario o te paso el precio? 😊", [
      { id: "SHOW_TEMARIO", title: "Ver temario" },
      { id: "SHOW_PRICE", title: "Precio" },
      { id: "SHOW_HOW", title: "Cómo se usa" }
    ]);

    await updateConversation(convo.id, { state: "MENU" });
    return;
  }

  if (choiceId === "SHOW_TEMARIO") {
    const t1 = await getOrUploadAsset(ASSETS.temario1.key, ASSETS.temario1.file, ASSETS.temario1.mime);
    await sendImageById(from, t1, "Temario (parte 1) 📚");
    const t2 = await getOrUploadAsset(ASSETS.temario2.key, ASSETS.temario2.file, ASSETS.temario2.mime);
    await sendImageById(from, t2, "Temario (parte 2) 📚");

    await sendButtons(from, "¿Te paso precio o el video explicativo? 👇", [
      { id: "SHOW_PRICE", title: "Precio" },
      { id: "SHOW_VIDEO_EXPL", title: "Video" },
      { id: "SHOW_INCLUDES", title: "Ver incluye" }
    ]);
    await updateConversation(convo.id, { state: "MENU" });
    return;
  }

  if (choiceId === "SHOW_VIDEO_EXPL") {
    const v = await getOrUploadAsset(ASSETS.videoExp.key, ASSETS.videoExp.file, ASSETS.videoExp.mime);
    await sendVideoById(from, v, "Aquí te explico cómo funciona 😊");
    await updateConversation(convo.id, { state: "MENU" });
    return;
  }

  if (choiceId === "SHOW_HOW") {
    await sendText(from,
`Te explico 💅✨
Las plantillas se te envían por este WhatsApp de forma inmediata, listas para imprimir en PDF.

👉 Se imprimen en hoja normal (carta u oficio) y puedes plastificarlas con papel contact o acetato, para reutilizarlas ✨`
    );

    await sendButtons(from, "¿Te enseño el video explicativo o prefieres ver precio? 👇", [
      { id: "SHOW_VIDEO_EXPL", title: "Video" },
      { id: "SHOW_PRICE", title: "Precio" },
      { id: "SHOW_INCLUDES", title: "Ver incluye" }
    ]);
    await updateConversation(convo.id, { state: "MENU" });
    return;
  }

  if (choiceId === "SHOW_PRICE") {
    await sendButtons(from,
`👀 Tengo 2 opciones:
✅ Completo: $75 (26 PDFs + clases + 2 cursos + extras)
✅ Solo PDFs: $55 (26 PDFs)

¿Cuál te interesa?`,
      [
        { id: "BUY_75", title: "Completo $75" },
        { id: "BUY_55", title: "Solo PDFs $55" },
        { id: "SHOW_INCLUDES", title: "Ver incluye" }
      ]
    );
    await updateConversation(convo.id, { state: "PRICE" });
    return;
  }

  if (choiceId === "BUY_75" || choiceId === "BUY_55") {
    const pagoId = await getOrUploadAsset(ASSETS.pago.key, ASSETS.pago.file, ASSETS.pago.mime);
    await sendImageById(from, pagoId, "Datos para pago ✅ (Transferencia / Oxxo)");

    await sendText(from,
`Cuando realices el pago, envíame aquí tu comprobante (captura) ✅
y te envío el material de inmediato.`
    );

    await updateConversation(convo.id, { state: "WAITING_PROOF" });
    return;
  }
}
