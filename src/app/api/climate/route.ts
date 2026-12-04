import { NextResponse, type NextRequest } from "next/server";
import { loadClimate } from "@/lib/climate/met";
import type { ClimateData } from "@/lib/climate/types";

// The Futels Climate dashboard's data: the forecast for all 64 districts in one answer, with no parameters, so
// Vercel's CDN can keep one copy and serve everyone from it. A good answer is kept 30 minutes (and served a while
// longer while a fresh one is fetched); a partial one 5 minutes; a failure is never cached, so the page says
// "couldn't load" instead of showing old or made-up numbers.
//
// MET Norway must not be asked more than needed, so besides the CDN:
//  - an address with a query string (?x=1, which the CDN would treat as a new page) is refused;
//  - each server instance keeps its last good answer for 30 minutes, and requests that arrive while a fetch is
//    running wait for that same fetch instead of starting their own.

export const maxDuration = 60;

/** Fewer districts than this and the answer counts as a failure. */
const ENOUGH = 56;
const KEEP_MS = 30 * 60_000;
const KEEP_PARTIAL_MS = 5 * 60_000;

let kept: { at: number; data: ClimateData } | null = null;
let running: Promise<ClimateData> | null = null;

async function climate(): Promise<ClimateData> {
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

const failed = () => NextResponse.json({ error: "The forecast couldn't be loaded" }, { status: 503, headers: { "Cache-Control": "no-store" } });

export async function GET(request: NextRequest) {
  if (request.nextUrl.search) {
    return NextResponse.json({ error: "This address takes no parameters" }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
  try {
    const data = await climate();
    if (data.districts.length < ENOUGH) return failed();
    const cache = data.missing.length
      ? "public, max-age=60, s-maxage=300"
      : "public, max-age=300, s-maxage=1800, stale-while-revalidate=1800";
    return NextResponse.json(data, { headers: { "Cache-Control": cache } });
  } catch {
    return failed();
  }
}
