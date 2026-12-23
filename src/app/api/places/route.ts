import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { placeOfUnit } from "@/lib/climate/unions";
import { lookupUnit, unitName } from "@/lib/places";
import { isRateLimited } from "@/lib/rate-limit";

// Names the union / paurashava / ward for the ফসলবন্ধু farmer app, and finds the visitor's own place for Futels
// Climate (the page and the Android app): `place` is the name as the boundaries have it, in English; `area` is the
// matching place in the union list, with its Bangla name and the id for /api/climate/place/…. The location comes in
// a POST body (never the URL, so it isn't written to request logs), is rounded to about 100 m, and is not stored.
export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  // Many phones can share one address (mobile internet), so this is a generous limit.
  if (isRateLimited(`places:${ip}`, 120, 60_000)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Send JSON: { lat, lon }" }, { status: 400 });
  }
  const { lat, lon } = (body ?? {}) as { lat?: unknown; lon?: unknown };
  // Bangladesh and a little around it.
  if (typeof lat !== "number" || typeof lon !== "number" || lat < 20 || lat > 27 || lon < 87.5 || lon > 93) {
    return NextResponse.json({ error: "lat and lon must be numbers inside Bangladesh" }, { status: 400 });
  }
  const unit = lookupUnit(Math.round(lat * 1000) / 1000, Math.round(lon * 1000) / 1000);
  const found = unit < 0 ? { place: null, area: null } : { place: unitName(unit), area: placeOfUnit(unit) };
  return NextResponse.json(found, { headers: { "Cache-Control": "no-store" } });
}
