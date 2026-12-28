import dotenv from "dotenv";

dotenv.config();

const webUrl = (process.env.WEB_URL || "http://localhost:3000").replace(/\/+$/, "");
const configuredJwksUrl = process.env.BETTER_AUTH_JWKS_URL?.trim();
// In production a missing/localhost JWKS URL would make every JWT check
// fail, so derive it from the deployed web URL instead.
const jwksUrl =
  configuredJwksUrl &&
  !(process.env.NODE_ENV === "production" && configuredJwksUrl.includes("localhost"))
    ? configuredJwksUrl
    : `${webUrl}/api/auth/jwks`;

const env = {
  PORT: Number(process.env.PORT) || 8000,
  NODE_ENV: process.env.NODE_ENV || "development",
  DATABASE_URL: process.env.DATABASE_URL || process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/bechedaw",
  BETTER_AUTH_JWKS_URL: jwksUrl,
  WEB_URL: webUrl,
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY || "",
  STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET || "",
  STRIPE_CURRENCY: (process.env.STRIPE_CURRENCY || "bdt").toLowerCase(),
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || "",
  GEMINI_MODEL: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
  ALLOWED_ORIGINS: (process.env.ALLOWED_ORIGINS || "http://localhost:3000")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
};

export default env;
