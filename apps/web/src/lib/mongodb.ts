import { MongoClient } from "mongodb";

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
    // Do NOT attachDatabasePool() here: it closes the MongoClient when
    // Vercel suspends the function, and a closed MongoClient cannot be
    // reused on thaw (MongoTopologyClosedError on every auth request).
    // The driver reconnects dead sockets on its own after freeze/thaw.
  }
  return globalForMongo.mongoClient;
}

export function getMongoDb() {
  return getMongoClient().db("bechedaw");
}
