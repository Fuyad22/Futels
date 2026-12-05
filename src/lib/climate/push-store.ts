import "server-only";
import type { Collection } from "mongodb";
import { getDb } from "@/lib/mongodb";
import type { PushSubscriptionJSON } from "./push";

// Browsers that asked for Futels Climate's warning notifications (the `climate_push` collection), one document
// per push address. Nothing about the person is kept: only the browser's push address and keys, the district
// they chose, the language, and which warnings were already sent (so none is sent twice).
export type ClimatePushDoc = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  district: string;
  lang: "en" | "bn";
  /** Ids of warnings already sent (alerts.ts alertId), newest last, the last 60 only. */
  sent: string[];
  createdAt: Date;
  updatedAt: Date;
};

let indexesReady: Promise<unknown> | null = null;

async function collection(): Promise<Collection<ClimatePushDoc>> {
  const c = (await getDb()).collection<ClimatePushDoc>("climate_push");
  indexesReady ??= c.createIndex({ endpoint: 1 }, { unique: true }).catch((error) => {
    indexesReady = null;
    throw error;
  });
  await indexesReady;
  return c;
}

/** Adds a browser, or changes its district and language (the warnings already sent are kept). */
export async function saveClimatePush(sub: PushSubscriptionJSON, district: string, lang: "en" | "bn") {
  const now = new Date();
  await (await collection()).updateOne(
    { endpoint: sub.endpoint },
    { $set: { keys: sub.keys, district, lang, updatedAt: now }, $setOnInsert: { endpoint: sub.endpoint, sent: [], createdAt: now } },
    { upsert: true },
  );
}

export async function removeClimatePush(endpoint: string) {
  await (await collection()).deleteOne({ endpoint });
}

export async function allClimatePush(): Promise<ClimatePushDoc[]> {
  return (await collection()).find({}, { projection: { _id: 0 } }).toArray();
}

export async function markClimatePushSent(endpoint: string, ids: string[]) {
  await (await collection()).updateOne({ endpoint }, { $push: { sent: { $each: ids, $slice: -60 } } });
}
