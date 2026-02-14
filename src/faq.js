export function detectFAQIntent(textRaw) {
  const t = (textRaw || "").toLowerCase();

  if (/(imprim|impres|hoja|carta|oficio)/.test(t)) return "FAQ_IMPRIMIR";
  if (/(como se usa|cómo se usa|usar|forrar|plastif|acetato|contact)/.test(t)) return "FAQ_USO";
  if (/(ubicad|donde estan|dónde están|quer[eé]taro|de donde son)/.test(t)) return "FAQ_UBICACION";
  if (/(env[ií]o|cuando llega|inmediat|por whatsapp|entrega)/.test(t)) return "FAQ_ENTREGA";
  if (/(precio|cu[aá]nto|costo)/.test(t)) return "FAQ_PRECIO";

  return null;
}

export const FAQ_ANSWERS = {
  FAQ_IMPRIMIR:
`Sí 😊 Se imprimen en hoja normal (carta u oficio).
✨ Puedes forrarlas con papel contact o acetato para reutilizarlas muchas veces.`,

  FAQ_USO:
`Te explico 💅✨
👉 Se imprimen en hoja normal y puedes plastificarlas con papel contact o acetato.
Así practicas encima y las reutilizas las veces que quieras ✨`,

  FAQ_UBICACION:
`Estamos en Querétaro 😊 pero no importa dónde estés:
📲 el material es digital y se entrega por este mismo WhatsApp, al instante.`,

  FAQ_ENTREGA:
`La entrega es inmediata 📲
Te llega por este mismo WhatsApp (PDF + videos/bonos) listo para usar o imprimir 💕`,

  FAQ_PRECIO:
`Tengo 2 opciones 😊
✅ Completo: $75 (PDF + videos + cursos + extras)
✅ Solo PDFs: $55
¿Quieres ver qué incluye primero o te paso la forma de pago?`
};
