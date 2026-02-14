import { getOrCreateConversation, listConversations } from "./db.js";

const c = await getOrCreateConversation("5214426651403");
console.log("Convo:", c);

const all = await listConversations(10);
console.log("Recent convos:", all.length);
process.exit(0);
