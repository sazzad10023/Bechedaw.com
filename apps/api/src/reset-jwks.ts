/**
 * One-off maintenance script: clear stored BetterAuth JWKS keys.
 *
 * Run with: npm run reset-jwks --workspace=@bechedaw/api
 *
 * Why: the JWT plugin encrypts its private signing key with
 * BETTER_AUTH_SECRET. If that secret was added/changed after the first
 * key was created, the web app can no longer decrypt the key and every
 * get-session/token request fails with HTTP 500 ("Failed to decrypt
 * private key"), which looks like being logged out right after login.
 * Deleting the stored keys lets BetterAuth mint a fresh key encrypted
 * with the current secret on the next login. Existing sessions stay
 * valid; users may simply need to log in again.
 */
import mongoose from "mongoose";
import connectDB, { disconnectDB } from "./config/db";

async function main(): Promise<void> {
  await connectDB();
  const db = mongoose.connection.db;
  if (!db) throw new Error("MongoDB connection has no database handle");

  const result = await db.collection("jwks").deleteMany({});
  console.log(`Deleted ${result.deletedCount} stored JWKS key(s).`);
  console.log("Now log in again on the website; a fresh key will be created.");

  await disconnectDB();
}

main().catch((error: unknown) => {
  console.error("reset-jwks failed:", error);
  process.exit(1);
});
