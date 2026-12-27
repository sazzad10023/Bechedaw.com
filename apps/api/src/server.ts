import type { Server } from "http";
import app from "./app";
import connectDB, { disconnectDB } from "./config/db";
import env from "./config/env";

let server: Server | undefined;

const startServer = async (): Promise<void> => {
  try {
    await connectDB();
  } catch (error) {
    // Degraded mode: keep listening so /health (and smoke tests) still
    // respond even when MongoDB is unreachable. DB-backed routes will
    // fail until the database becomes available.
    console.error(
      "MongoDB connection failed; starting API in degraded mode:",
      error instanceof Error ? error.message : error
    );
  }

  server = app.listen(env.PORT, () => {
    console.log(`Server running on http://localhost:${env.PORT}`);
  });
};

const shutdown = async (signal: string): Promise<void> => {
  console.log(`Received ${signal}. Shutting down...`);
  if (server) {
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  } else {
    await disconnectDB();
    process.exit(0);
  }
};

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});

void startServer();
