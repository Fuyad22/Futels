import "server-only";
import type { Collection } from "mongodb";
import { getDb } from "./mongodb";

// Early-access signups from the homepage, one document per email
// (the `waitlist` collection).
type WaitlistDoc = {
  email: string;
  source: string;
  createdAt: Date;
};

let indexesReady: Promise<unknown> | null = null;

async function waitlistCollection(): Promise<Collection<WaitlistDoc>> {
  const collection = (await getDb()).collection<WaitlistDoc>("waitlist");
  indexesReady ??= collection.createIndex({ email: 1 }, { unique: true }).catch((error) => {
    indexesReady = null;
    throw error;
  });
  await indexesReady;
  return collection;
}

/** Adds the email once; signing up again is a no-op. */
export async function addToWaitlist(email: string, source: string): Promise<"added" | "exists"> {
  const result = await (await waitlistCollection()).updateOne(
    { email },
    { $setOnInsert: { email, source, createdAt: new Date() } },
    { upsert: true }
  );
  return result.upsertedCount > 0 ? "added" : "exists";
}
