import "server-only";
import { MongoClient, type Db } from "mongodb";

// One shared client (and connection pool) per server process. The promise is
// kept on globalThis so dev hot reloads reuse it instead of opening a new pool
// on every edit.
const globalForMongo = globalThis as typeof globalThis & {
  futelsMongo?: Promise<MongoClient>;
};

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.MONGODB_URI);
}

function connect(uri: string): Promise<MongoClient> {
  const promise = new MongoClient(uri, { appName: "futels" }).connect();
  // Forget a failed attempt so the next request retries instead of reusing it.
  promise.catch(() => {
    if (globalForMongo.futelsMongo === promise) globalForMongo.futelsMongo = undefined;
  });
  return promise;
}

export async function getDb(): Promise<Db> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set.");
  globalForMongo.futelsMongo ??= connect(uri);
  const client = await globalForMongo.futelsMongo;
  return client.db(process.env.MONGODB_DB || "futels");
}
