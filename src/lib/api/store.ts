import "server-only";
import { ObjectId, type Collection } from "mongodb";
import { getDb } from "@/lib/mongodb";
import type { PlanId } from "./plans";

// API keys (`api_keys`) and how much each key used each day (`api_usage`, one document per key and Dhaka day,
// dropped after about 13 months).

export type ApiKey = {
  id: string;
  hash: string;
  shown: string;
  /** Who the key is for: a company or person's name. */
  name: string;
  email: string;
  plan: PlanId;
  active: boolean;
  createdAt: Date;
  /** The paid month runs out then; the key stops working after it (null = no end date). */
  paidUntil: Date | null;
  lastUsedAt: Date | null;
  note?: string;
};

type KeyDoc = Omit<ApiKey, "id"> & { _id: ObjectId };
type UsageDoc = { _id: string; keyId: string; day: string; units: number; calls: number; at: Date };

let ready: Promise<unknown> | null = null;

async function collections(): Promise<{ keys: Collection<KeyDoc>; usage: Collection<UsageDoc> }> {
  const db = await getDb();
  const keys = db.collection<KeyDoc>("api_keys");
  const usage = db.collection<UsageDoc>("api_usage");
  ready ??= Promise.all([
    keys.createIndex({ hash: 1 }, { unique: true }),
    usage.createIndex({ keyId: 1, day: -1 }),
    usage.createIndex({ at: 1 }, { expireAfterSeconds: 400 * 86_400 }),
  ]).catch((error) => {
    ready = null;
    throw error;
  });
  await ready;
  return { keys, usage };
}

const toKey = ({ _id, ...rest }: KeyDoc): ApiKey => ({ ...rest, id: _id.toHexString() });
const toId = (id: string) => (/^[a-f0-9]{24}$/.test(id) ? new ObjectId(id) : null);

export async function findKeyByHash(hash: string): Promise<ApiKey | null> {
  const doc = await (await collections()).keys.findOne({ hash });
  return doc ? toKey(doc) : null;
}

export async function findKeyById(id: string): Promise<ApiKey | null> {
  const _id = toId(id);
  if (!_id) return null;
  const doc = await (await collections()).keys.findOne({ _id });
  return doc ? toKey(doc) : null;
}

/** The keys a person may connect an AI app with: those made for one of their confirmed email addresses. */
export async function keysForEmails(emails: string[]): Promise<ApiKey[]> {
  if (!emails.length) return [];
  return (await (await collections()).keys.find({ email: { $in: emails } }, { projection: { hash: 0 } }).sort({ createdAt: -1 }).toArray()).map((doc) => toKey({ ...doc, hash: "" }));
}

export async function insertKey(key: Omit<ApiKey, "id">): Promise<string> {
  const { insertedId } = await (await collections()).keys.insertOne({ ...key, _id: new ObjectId() });
  return insertedId.toHexString();
}

export async function allKeys(): Promise<ApiKey[]> {
  return (await (await collections()).keys.find({}, { projection: { hash: 0 } }).sort({ createdAt: -1 }).toArray()).map((doc) => toKey({ ...doc, hash: "" }));
}

export async function updateKey(id: string, set: Partial<Pick<ApiKey, "active" | "plan" | "paidUntil" | "note">>): Promise<boolean> {
  const _id = toId(id);
  if (!_id) return false;
  return (await (await collections()).keys.updateOne({ _id }, { $set: set })).matchedCount === 1;
}

export async function deleteKey(id: string): Promise<boolean> {
  const _id = toId(id);
  if (!_id) return false;
  return (await (await collections()).keys.deleteOne({ _id })).deletedCount === 1;
}

/** Adds `units` to today's count and returns the new total (in one step, so two servers can't both slip past the limit). */
export async function addUsage(keyId: string, day: string, units: number): Promise<number> {
  const { usage, keys } = await collections();
  const doc = await usage.findOneAndUpdate(
    { _id: `${keyId}:${day}` },
    { $inc: { units, calls: 1 }, $setOnInsert: { keyId, day }, $set: { at: new Date() } },
    { upsert: true, returnDocument: "after" },
  );
  // When it was last used, at most once a minute per key (no need to write the key on every call).
  void keys.updateOne({ _id: new ObjectId(keyId), $or: [{ lastUsedAt: null }, { lastUsedAt: { $lt: new Date(Date.now() - 60_000) } }] }, { $set: { lastUsedAt: new Date() } }).catch(() => {});
  return doc?.units ?? units;
}

/** Takes back units counted for a call that was refused for being over the limit, so the refusal itself costs nothing. */
export async function returnUsage(keyId: string, day: string, units: number): Promise<void> {
  await (await collections()).usage.updateOne({ _id: `${keyId}:${day}` }, { $inc: { units: -units, calls: -1 } });
}

export async function usageOn(day: string): Promise<Map<string, { units: number; calls: number }>> {
  const docs = await (await collections()).usage.find({ day }).toArray();
  return new Map(docs.map((doc) => [doc.keyId, { units: doc.units, calls: doc.calls }]));
}

export async function usageForKey(keyId: string, days: number): Promise<{ day: string; units: number; calls: number }[]> {
  const docs = await (await collections()).usage.find({ keyId }).sort({ day: -1 }).limit(days).toArray();
  return docs.map(({ day, units, calls }) => ({ day, units, calls }));
}
