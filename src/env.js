import dotenv from "dotenv";
dotenv.config();

function must(name) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env var: ${name}`);
  return v;
}

export const ENV = {
  PORT: Number(process.env.PORT || 8080),
  PUBLIC_BASE_URL: must("PUBLIC_BASE_URL"),

  GRAPH_API_VERSION: process.env.GRAPH_API_VERSION || "v21.0",
  WHATSAPP_TOKEN: must("WHATSAPP_TOKEN"),
  WHATSAPP_PHONE_NUMBER_ID: must("WHATSAPP_PHONE_NUMBER_ID"),
  WHATSAPP_VERIFY_TOKEN: must("WHATSAPP_VERIFY_TOKEN"),

  ADMIN_API_KEY: must("ADMIN_API_KEY"),

  MYSQL_HOST: must("MYSQL_HOST"),
  MYSQL_PORT: Number(process.env.MYSQL_PORT || 3306),
  MYSQL_USER: must("MYSQL_USER"),
  MYSQL_PASSWORD: must("MYSQL_PASSWORD"),
  MYSQL_DATABASE: must("MYSQL_DATABASE"),

  MYSQL_USE_SSL: (process.env.MYSQL_USE_SSL || "false").toLowerCase() === "true",
  MYSQL_SSL_REJECT_UNAUTHORIZED:
    (process.env.MYSQL_SSL_REJECT_UNAUTHORIZED || "true").toLowerCase() === "true"
};
