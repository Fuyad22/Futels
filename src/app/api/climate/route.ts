import { NextResponse } from "next/server";
import { loadClimate } from "@/lib/climate/met";

// The Futels Climate dashboard's data: the forecast for all 64 districts in one answer, with no parameters, so
// Vercel's CDN can keep one copy and serve everyone from it. A good answer is kept 30 minutes (and served a while
// longer while a fresh one is fetched); a partial one 5 minutes; a failure is never cached, so the page says
// "couldn't load" instead of showing old or made-up numbers.

/** Fewer districts than this and the answer counts as a failure. */
const ENOUGH = 56;

export async function GET() {
  try {
    const data = await loadClimate();
    if (data.districts.length < ENOUGH) {
      return NextResponse.json({ error: "The forecast couldn't be loaded" }, { status: 503, headers: { "Cache-Control": "no-store" } });
    }
    const cache = data.missing.length
      ? "public, max-age=60, s-maxage=300"
      : "public, max-age=300, s-maxage=1800, stale-while-revalidate=1800";
    return NextResponse.json(data, { headers: { "Cache-Control": cache } });
  } catch {
    return NextResponse.json({ error: "The forecast couldn't be loaded" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
