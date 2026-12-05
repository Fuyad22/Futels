import { DISTRICTS } from "./districts";
import type { AirData } from "./types";

// Air quality: the levels Futels Climate shows for a day's average PM2.5, and the check on what the daily job
// (scripts/fetch-air-quality.py) uploads.
//
// Levels: the US EPA's categories for 24-hour PM2.5 (µg/m³), as revised in 2024. Each value is the highest
// PM2.5 of its level.
export const AIR_LEVELS = [9, 35.4, 55.4, 125.4, 225.4, Infinity] as const;
export const AIR_COLOURS = ["#7cc47f", "#f2d45c", "#f5a453", "#e5534b", "#9b4f96", "#7e2b3a"] as const;

/** 0 good, 1 moderate, 2 unhealthy for sensitive groups, 3 unhealthy, 4 very unhealthy, 5 hazardous. */
export function airLevel(pm25: number): number {
  return AIR_LEVELS.findIndex((top) => Math.round(pm25 * 10) / 10 <= top);
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

/** The upload if it is exactly what the script sends (all 64 districts, sane numbers), otherwise null. */
export function checkAirUpload(input: unknown): AirData | null {
  if (!input || typeof input !== "object") return null;
  const x = input as Record<string, unknown>;
  if (typeof x.source !== "string" || x.source.length > 200) return null;
  if (typeof x.run !== "string" || !ISO.test(x.run) || typeof x.fetchedAt !== "string" || !ISO.test(x.fetchedAt)) return null;
  if (!Array.isArray(x.days) || x.days.length < 1 || x.days.length > 7 || !x.days.every((d) => typeof d === "string" && DAY.test(d))) return null;
  if (!x.districts || typeof x.districts !== "object") return null;
  const given = x.districts as Record<string, unknown>;
  if (Object.keys(given).length !== DISTRICTS.length) return null;
  const districts: AirData["districts"] = {};
  for (const { key } of DISTRICTS) {
    const d = given[key] as { pm25?: unknown } | undefined;
    const pm25 = d?.pm25;
    if (!Array.isArray(pm25) || pm25.length !== x.days.length) return null;
    if (!pm25.every((v) => typeof v === "number" && Number.isFinite(v) && v >= 0 && v < 2000)) return null;
    districts[key] = { pm25: pm25 as number[] };
  }
  return { source: x.source, run: x.run, fetchedAt: x.fetchedAt, days: x.days as string[], districts };
}
