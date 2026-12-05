import "server-only";
import { randomBytes } from "node:crypto";
import type { Collection } from "mongodb";
import { getDb } from "./mongodb";

// People who asked for Futels news by email (the `news_subscribers` collection), one document
// per email address. Double opt-in: a new address is "pending" until its owner opens the link
// in the confirmation email, and only "confirmed" addresses are ever sent news.
export type NewsSubscriber = {
  email: string;
  lang: "en" | "bn";
  status: "pending" | "confirmed" | "unsubscribed";
  /** Opened from the confirmation email. */
  confirmToken: string;
  /** Opened from the unsubscribe link in every email. Never changes. */
  unsubscribeToken: string;
  createdAt: Date;
  confirmedAt?: Date;
  unsubscribedAt?: Date;
};

let indexesReady: Promise<unknown> | null = null;

async function subscribers(): Promise<Collection<NewsSubscriber>> {
  const collection = (await getDb()).collection<NewsSubscriber>("news_subscribers");
  indexesReady ??= Promise.all([
    collection.createIndex({ email: 1 }, { unique: true }),
    collection.createIndex({ confirmToken: 1 }),
    collection.createIndex({ unsubscribeToken: 1 }),
  ]).catch((error) => {
    indexesReady = null;
    throw error;
  });
  await indexesReady;
  return collection;
}

const newToken = () => randomBytes(24).toString("hex");

export type SubscribeResult =
  /** Needs a confirmation email with this token. */
  | { kind: "confirm"; confirmToken: string; unsubscribeToken: string }
  /** Already confirmed: nothing to send, and the visitor sees the same message as a new person. */
  | { kind: "already" };

/** Adds the address as pending, or restarts confirmation for a pending or unsubscribed one. */
export async function requestNewsSubscription(email: string, lang: "en" | "bn"): Promise<SubscribeResult> {
  const collection = await subscribers();
  const existing = await collection.findOne({ email });
  if (existing?.status === "confirmed") return { kind: "already" };

  const confirmToken = newToken();
  const unsubscribeToken = existing?.unsubscribeToken ?? newToken();
  await collection.updateOne(
    { email },
    {
      $set: { lang, status: "pending", confirmToken, unsubscribeToken },
      $unset: { unsubscribedAt: "" },
      $setOnInsert: { email, createdAt: new Date() },
    },
    { upsert: true }
  );
  return { kind: "confirm", confirmToken, unsubscribeToken };
}

/** Confirms the address that owns this token. Returns the language they signed up in, or null. */
export async function confirmNewsSubscription(token: string): Promise<"en" | "bn" | null> {
  if (!/^[a-f0-9]{48}$/.test(token)) return null;
  const doc = await (await subscribers()).findOneAndUpdate(
    { confirmToken: token, status: { $in: ["pending", "confirmed"] } },
    { $set: { status: "confirmed", confirmedAt: new Date() } }
  );
  return doc ? doc.lang : null;
}

/** Unsubscribes the address that owns this token. Returns their language, or null. */
export async function unsubscribeNews(token: string): Promise<"en" | "bn" | null> {
  if (!/^[a-f0-9]{48}$/.test(token)) return null;
  const doc = await (await subscribers()).findOneAndUpdate(
    { unsubscribeToken: token },
    { $set: { status: "unsubscribed", unsubscribedAt: new Date() } }
  );
  return doc ? doc.lang : null;
}

/** Everyone who confirmed the news email list (for sending a post from the admin dashboard). */
export async function confirmedNewsSubscribers(): Promise<Pick<NewsSubscriber, "email" | "lang" | "unsubscribeToken">[]> {
  return (await subscribers())
    .find({ status: "confirmed" }, { projection: { _id: 0, email: 1, lang: 1, unsubscribeToken: 1 } })
    .toArray();
}
