import { DISTRICTS } from "./districts";
import { districtPlace } from "./place-names";
import type { ChosenPlace, KeptPlace } from "./types";

// Finding the visitor's own union from their device's location, for components/use-my-place.ts and the Chrome extension
// (scripts/build-plugins.mjs). Browser code without React, tested in tests/locate.test.ts. The location is rounded to
// about 100 m and sent once to /api/places, which answers with the union and keeps nothing; this device remembers it, to
// see whether the visitor has moved on. The Android app does the same (Here.kt, Place.kt).

const MINUTE = 60_000;
/** Metres. Unions are about 5 km across, so within this the union is as good as certain. */
const GOOD = 1_500;
/** Rougher than this (a computer that only knows its internet provider), only the district is trusted. */
export const ROUGH = 5_000;
/** Moved less than this since the union was looked up: still the same place. */
const SAME_PLACE = 500;

export class LocateError extends Error {
  why: "denied" | "notFound";
  constructor(why: "denied" | "notFound") {
    super(why);
    this.why = why;
  }
}

export type Here = { lat: number; lon: number; accuracy: number };

const read = (options: PositionOptions) =>
  new Promise<Here>((ok, no) =>
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => ok({ lat: coords.latitude, lon: coords.longitude, accuracy: coords.accuracy }),
      (error) => no(new LocateError(error.code === 1 ? "denied" : "notFound")),
      options,
    ),
  );

/**
 * Where the device is: the quick way (Wi-Fi and phone masts) first, and GPS when that isn't exact enough. A position
 * the device read up to `maxAge` ms ago will do.
 */
export async function whereAmI(maxAge: number): Promise<Here> {
  const quick = await read({ enableHighAccuracy: false, timeout: 10_000, maximumAge: maxAge }).catch((error: LocateError) => {
    if (error.why === "denied") throw error;
    return null;
  });
  if (quick && quick.accuracy <= GOOD) return quick;
  const gps = await read({ enableHighAccuracy: true, timeout: 20_000, maximumAge: maxAge }).catch(() => null);
  const best = [quick, gps].filter((x) => x !== null).sort((a, b) => a.accuracy - b.accuracy)[0];
  if (!best) throw new LocateError("notFound");
  return best;
}

const round = (degrees: number) => Math.round(degrees * 1000) / 1000;

/** Metres between two points, near enough over a few kilometres. */
export function metresBetween([lat1, lon1]: [number, number], [lat2, lon2]: [number, number]): number {
  const degree = 111_320;
  return Math.hypot((lat2 - lat1) * degree, (lon2 - lon1) * degree * Math.cos((lat1 * Math.PI) / 180));
}

export type Found = { place: KeptPlace; rough: boolean };

/**
 * The visitor's place, or null when they are outside Bangladesh. `last` is the place found before: when they are still
 * there, nothing is sent. A position that isn't exact doesn't count as having moved while the old place lies within its
 * circle, unless they asked. With a rough location the answer is the district's town. `fresh`: they asked just now, so
 * the position is read anew. `site` is for code that doesn't run on the website itself.
 */
export async function myPlace(last: KeptPlace | null, fresh = false, site = ""): Promise<Found | null> {
  const here = await whereAmI(fresh ? 0 : 2 * MINUTE);
  // Clearly another country: nothing is sent. (The same box as in /api/places.)
  if (here.lat < 20 || here.lat > 27 || here.lon < 87.5 || here.lon > 93) return null;
  const at: [number, number] = [round(here.lat), round(here.lon)];
  const seen = Date.now();
  const near = fresh || here.accuracy <= GOOD ? SAME_PLACE : here.accuracy;
  if (last?.auto && last.at && last.kind !== "district" && metresBetween(last.at, at) < near) return { place: { ...last, seen }, rough: false };
  const res = await fetch(`${site}/api/places`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ lat: at[0], lon: at[1] }),
  }).catch(() => null);
  if (!res?.ok) throw new LocateError("notFound");
  const { area } = (await res.json()) as { area: ChosenPlace | null };
  if (!area) return null;
  if (here.accuracy > ROUGH) return { place: { ...districtPlace(DISTRICTS.find((d) => d.key === area.district)!), auto: true, seen }, rough: true };
  const { id, kind, bn, en, upazila, district } = area;
  return { place: { id, kind, bn, en, upazila, district, auto: true, at, seen }, rough: false };
}

/**
 * What the visitor has allowed: "granted", "denied", or "prompt" (the browser will ask; `onAllowed` is called when they
 * say yes). Null when it can't be told.
 */
export async function locationPermission(onAllowed?: () => void): Promise<PermissionState | null> {
  try {
    const status = await navigator.permissions.query({ name: "geolocation" });
    if (status.state === "prompt" && onAllowed) status.addEventListener("change", () => status.state === "granted" && onAllowed(), { once: true });
    return status.state;
  } catch {
    return null; // an older browser
  }
}

/**
 * Whether this page may ask at all. Only Futels Climate's own address allows location (next.config.ts), and Chrome
 * goes by the address the visit began with: someone who came here from another page of the site without a full page
 * load would be refused without being asked.
 */
export function mayAskHere(): boolean {
  const page = document as Document & { featurePolicy?: { allowsFeature(name: string): boolean } };
  return page.featurePolicy?.allowsFeature("geolocation") ?? true;
}
