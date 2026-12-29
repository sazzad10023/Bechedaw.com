import { MongoClient } from "mongodb";
import { attachDatabasePool } from "@vercel/functions";

const uri =
  process.env.MONGODB_URI ||
  process.env.DATABASE_URL ||
  "mongodb://127.0.0.1:27017/bechedaw";

const globalForMongo = globalThis as unknown as {
  mongoClient?: MongoClient;
};

export function getMongoClient(): MongoClient {
  if (!globalForMongo.mongoClient) {
    globalForMongo.mongoClient = new MongoClient(uri, {
      maxPoolSize: 5,
      minPoolSize: 0,
      maxIdleTimeMS: 60_000,
      serverSelectionTimeoutMS: 10_000,
      retryWrites: true,
    });
    // Vercel freezes idle functions; without this the pooled MongoDB
    // topology is closed on thaw and auth fails with
    // MongoTopologyClosedError until the instance is recycled.
    attachDatabasePool(globalForMongo.mongoClient);
  }
  return globalForMongo.mongoClient;
}

export function getMongoDb() {
  return getMongoClient().db("bechedaw");
}
