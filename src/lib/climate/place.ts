import "server-only";
import { PLACE_HOURS, fetchPoint, summarise } from "./met";
import type { ClimatePlace, PlaceClimate } from "./types";

// One place's forecast (a union, or a district town), for /api/climate/place/… and the weather box. Vercel's CDN
// keeps the answer; behind it each server instance keeps what it fetched until MET Norway's own Expires time (about
// 30 minutes), which is when it may be asked again, and then only "has it changed since?" (If-Modified-Since).

type Kept = { data: PlaceClimate; until: number; lastModified: string | null };
const kept = new Map<string, Kept>();
const running = new Map<string, Promise<Kept>>();
const KEEP_AT_MOST = 1000;
const MINUTE = 60_000;

async function load(place: ClimatePlace, before: Kept | undefined): Promise<Kept> {
  const { json, expires, lastModified } = await fetchPoint(place, before?.lastModified);
  const now = Date.now();
  // MET's time, but never less than 5 minutes from now or more than an hour.
  const until = Math.min(Math.max(expires, now + 5 * MINUTE), now + 60 * MINUTE);
  const fetchedAt = new Date(now).toISOString();
  if (!json) return { data: { ...before!.data, fetchedAt }, until, lastModified };
  const height = Math.round(json.geometry?.coordinates[2] ?? 0);
  return { data: { fetchedAt, modelRun: json.properties.meta.updated_at, place: { ...place, height }, ...summarise(json, PLACE_HOURS) }, until, lastModified };
}

/** The place's forecast, and until when it is the newest there is (ms). Throws when it can't be fetched. */
export async function getPlaceClimate(place: ClimatePlace): Promise<{ data: PlaceClimate; until: number }> {
  const have = kept.get(place.id);
  if (have && have.until > Date.now()) return have;
  let work = running.get(place.id);
  if (!work) {
    work = load(place, have)
      .then((fresh) => {
        kept.delete(place.id); // so that the newest is last
        kept.set(place.id, fresh);
        if (kept.size > KEEP_AT_MOST) kept.delete(kept.keys().next().value!);
        return fresh;
      })
      .finally(() => running.delete(place.id));
    running.set(place.id, work);
  }
  return work;
}
