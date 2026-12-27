import type { IncomingMessage, ServerResponse } from "http";
import app from "../src/app";
import { ensureDBConnection } from "../src/config/db";

/**
 * Vercel serverless entry point.
 *
 * Lazily connects to MongoDB (cached across warm invocations via
 * ensureDBConnection) before handing the request to the Express app.
 * If the database is unreachable the request still reaches Express so
 * /health can report "degraded" instead of the function crashing.
 */
export default async function handler(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  try {
    await ensureDBConnection();
  } catch (error) {
    console.error(
      "MongoDB connection failed (degraded mode):",
      error instanceof Error ? error.message : error
    );
  }

  app(req as never, res as never);
}
