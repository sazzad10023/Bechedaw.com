import mongoose from "mongoose";
import env from "./env";

let connectionPromise: Promise<typeof mongoose> | null = null;

/**
 * Connect to MongoDB, reusing an in-flight/established connection.
 * Safe to call on every serverless invocation: the promise is cached
 * across warm invocations and reset if connecting fails.
 */
export const ensureDBConnection = async (): Promise<void> => {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(env.DATABASE_URL, {
        serverSelectionTimeoutMS: 5000,
      })
      .catch((error: unknown) => {
        connectionPromise = null;
        throw error;
      });
  }

  await connectionPromise;
};

const connectDB = async (): Promise<void> => {
  await ensureDBConnection();
  console.log("MongoDB connected successfully");
};

export const disconnectDB = async (): Promise<void> => {
  connectionPromise = null;
  await mongoose.disconnect();
};

export const getDatabaseStatus = (): "connected" | "disconnected" => {
  return mongoose.connection.readyState === 1 ? "connected" : "disconnected";
};

export default connectDB;
