import "server-only";
import { loadClimate } from "./met";
import type { ClimateData } from "./types";

// The latest forecast for all 64 districts, shared by /api/climate (the dashboard) and the daily warning
// notifications, so MET Norway is asked as little as possible: each server instance keeps its last good answer
// for 30 minutes (a partial one for 5), and requests that arrive while a fetch is running wait for that same
// fetch instead of starting their own.

/** Fewer districts than this and the answer counts as a failure. */
export const ENOUGH = 56;
const KEEP_MS = 30 * 60_000;
const KEEP_PARTIAL_MS = 5 * 60_000;

let kept: { at: number; data: ClimateData } | null = null;
let running: Promise<ClimateData> | null = null;

export async function getClimate(): Promise<ClimateData> {
  const now = Date.now();
  if (kept && now - kept.at < (kept.data.missing.length ? KEEP_PARTIAL_MS : KEEP_MS)) return kept.data;
  running ??= loadClimate()
    .then((data) => {
      if (data.districts.length >= ENOUGH) kept = { at: Date.now(), data };
      return data;
    })
    .finally(() => {
      running = null;
    });
  return running;
}
