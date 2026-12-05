import "server-only";
import { getDb } from "@/lib/mongodb";
import type { AirData } from "./types";

// The latest air-quality forecast (the `climate_air` collection, one document): replaced by each upload.

type AirDoc = AirData & { _id: "latest"; savedAt: Date };

const collection = async () => (await getDb()).collection<AirDoc>("climate_air");

export async function saveAir(data: AirData) {
  await (await collection()).replaceOne({ _id: "latest" }, { ...data, savedAt: new Date() }, { upsert: true });
}

export async function latestAir(): Promise<AirData | null> {
  const doc = await (await collection()).findOne({ _id: "latest" }, { projection: { _id: 0, savedAt: 0 } });
  return doc ? (doc as AirData) : null;
}
