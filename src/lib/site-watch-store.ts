import "server-only";
import { ObjectId, type Collection } from "mongodb";
import { getDb } from "./mongodb";
import type { WatchedSite } from "./site-watch";

// The websites Futels Security watches for customers (`watched_sites`), one document per website and customer.

type SiteDoc = Omit<WatchedSite, "id"> & { _id: ObjectId; /** A check is running until then, so no site is checked (or emailed about) twice at once. */ lockedUntil?: Date };

const LOCK_MS = 3 * 60_000;
const HISTORY = 400; // a bit over a year of daily checks

let ready: Promise<unknown> | null = null;

async function sites(): Promise<Collection<SiteDoc>> {
  const collection = (await getDb()).collection<SiteDoc>("watched_sites");
  ready ??= Promise.all([collection.createIndex({ host: 1, email: 1 }, { unique: true }), collection.createIndex({ active: 1, nextCheckAt: 1 })]).catch((error) => {
    ready = null;
    throw error;
  });
  await ready;
  return collection;
}

const toSite = ({ _id, ...rest }: SiteDoc): WatchedSite => ({ ...rest, id: _id.toHexString() });
const toId = (id: string) => (/^[a-f0-9]{24}$/.test(id) ? new ObjectId(id) : null);

export async function allWatchedSites(): Promise<WatchedSite[]> {
  return (await (await sites()).find({}, { projection: { history: 0 } }).sort({ createdAt: -1 }).toArray()).map(toSite);
}

export async function countWatchedSites(email: string, plan: WatchedSite["plan"]): Promise<number> {
  return (await sites()).countDocuments({ email, plan });
}

/** Adds a site. Returns its id, or null when this customer already has it. */
export async function addWatchedSite(site: Omit<WatchedSite, "id">): Promise<string | null> {
  try {
    const { insertedId } = await (await sites()).insertOne({ ...site, _id: new ObjectId() });
    return insertedId.toHexString();
  } catch (error) {
    if ((error as { code?: number }).code === 11000) return null;
    throw error;
  }
}

const unlocked = (now: Date) => ({ $or: [{ lockedUntil: { $exists: false } }, { lockedUntil: { $lte: now } }] });

/** Takes the site that has waited longest, if any is due. */
export async function claimDueSite(now: Date): Promise<WatchedSite | null> {
  const doc = await (await sites()).findOneAndUpdate(
    { active: true, nextCheckAt: { $lte: now }, ...unlocked(now) },
    { $set: { lockedUntil: new Date(now.getTime() + LOCK_MS) } },
    { sort: { nextCheckAt: 1 }, returnDocument: "after" },
  );
  return doc ? toSite(doc) : null;
}

/** Takes one site to check it now, due or not. null = gone, or being checked already. */
export async function claimSite(id: string, now: Date): Promise<WatchedSite | null> {
  const _id = toId(id);
  if (!_id) return null;
  const doc = await (await sites()).findOneAndUpdate({ _id, ...unlocked(now) }, { $set: { lockedUntil: new Date(now.getTime() + LOCK_MS) } }, { returnDocument: "after" });
  return doc ? toSite(doc) : null;
}

export async function countDueSites(now: Date): Promise<number> {
  return (await sites()).countDocuments({ active: true, nextCheckAt: { $lte: now } });
}

export type CheckOutcome = Required<Pick<WatchedSite, "nextCheckAt" | "last">> & Pick<WatchedSite, "statuses" | "certLevel" | "downSince">;

/** Saves what a check found and lets go of the site. */
export async function saveCheck(id: string, outcome: CheckOutcome): Promise<void> {
  const { downSince, statuses, certLevel, nextCheckAt, last } = outcome;
  await (await sites()).updateOne(
    { _id: new ObjectId(id) },
    {
      $set: { nextCheckAt, last, ...(statuses ? { statuses } : {}), ...(certLevel !== undefined ? { certLevel } : {}), ...(downSince ? { downSince } : {}) },
      $unset: { lockedUntil: "", ...(downSince ? {} : { downSince: "" }) },
      $push: { history: { $each: [{ at: last.at, outcome: last.outcome, ...(last.score !== undefined ? { score: last.score } : {}) }], $slice: -HISTORY } },
    },
  );
}

/** Pause, or start again. Starting again takes a new starting point, so old changes don't send an email. */
export async function setWatching(id: string, active: boolean, now: Date): Promise<void> {
  const _id = toId(id);
  if (!_id) return;
  await (await sites()).updateOne(
    { _id, active: !active },
    active ? { $set: { active, nextCheckAt: now }, $unset: { statuses: "", certLevel: "", downSince: "" } } : { $set: { active } },
  );
}

export async function deleteWatchedSite(id: string): Promise<void> {
  const _id = toId(id);
  if (_id) await (await sites()).deleteOne({ _id });
}
