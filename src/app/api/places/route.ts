import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { lookupPlace } from "@/lib/places";
import { isRateLimited } from "@/lib/rate-limit";

// Names the union / paurashava / ward for the ফসলবন্ধু farmer app. The location comes in
// a POST body (never the URL, so it isn't written to request logs), is rounded to about
// 100 m, and is not stored.
export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (isRateLimited(`places:${ip}`, 30, 60_000)) {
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
  const place = lookupPlace(Math.round(lat * 1000) / 1000, Math.round(lon * 1000) / 1000);
  return NextResponse.json({ place }, { headers: { "Cache-Control": "no-store" } });
}
