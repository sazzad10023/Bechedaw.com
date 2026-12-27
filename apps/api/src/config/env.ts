import dotenv from "dotenv";

dotenv.config();

const env = {
  PORT: Number(process.env.PORT) || 8000,
  NODE_ENV: process.env.NODE_ENV || "development",
  DATABASE_URL: process.env.DATABASE_URL || "mongodb://127.0.0.1:27017/bechedaw",
  BETTER_AUTH_JWKS_URL:
    process.env.BETTER_AUTH_JWKS_URL || "http://localhost:3000/api/auth/jwks",
  ALLOWED_ORIGINS: (process.env.ALLOWED_ORIGINS || "http://localhost:3000")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
};

export default env;
