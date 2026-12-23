import { NextResponse, type NextRequest } from "next/server";
import { getPlaceClimate } from "@/lib/climate/place";
import { findPlace } from "@/lib/climate/unions";
import { isRateLimited } from "@/lib/rate-limit";

// The forecast for one place: /api/climate/place/u2433 (a union, paurashava or city area; the ids are in
// /data/bd-unions.json) or /api/climate/place/barguna (a district's town). The same for everyone who asks, so
// Vercel's CDN keeps one copy per place until MET Norway has a newer one. As in /api/climate, an address with a
// query string is refused (the CDN would treat it as a new page) and a failure is never cached.

export const maxDuration = 30;

const answer = (error: string, status: number) => NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (request.nextUrl.search) return answer("This address takes no parameters", 400);
  const place = findPlace((await params).id);
  if (!place) return answer("No such place", 404);
  // Only what the CDN doesn't have gets here. Many phones can share one address, so this is a generous limit.
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (isRateLimited(`climate-place:${ip}`, 120, 60_000)) return answer("Too many requests", 429);
  try {
    const { data, until } = await getPlaceClimate(place);
    const seconds = Math.max(60, Math.round((until - Date.now()) / 1000));
    return NextResponse.json(data, { headers: { "Cache-Control": `public, max-age=300, s-maxage=${seconds}, stale-while-revalidate=1800` } });
  } catch {
    return answer("The forecast couldn't be loaded", 503);
  }
}
