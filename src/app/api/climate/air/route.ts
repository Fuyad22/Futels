import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { checkAirUpload } from "@/lib/climate/air";
import { latestAir, saveAir } from "@/lib/climate/air-store";
import { isDatabaseConfigured } from "@/lib/mongodb";

// Futels Climate's air quality.
//  GET:  the latest CAMS PM2.5 forecast for all 64 districts, kept by Vercel's CDN for 30 minutes.
//  POST: the daily job (.github/workflows/air-quality.yml) uploads a new forecast, with
//        "Authorization: Bearer <AIR_UPLOAD_SECRET>"; anyone else is refused.

export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store" };
const MAX_BYTES = 64_000;

function allowed(header: string | null): boolean {
  const secret = process.env.AIR_UPLOAD_SECRET;
  if (!secret || !header) return false;
  const given = Buffer.from(header);
  const wanted = Buffer.from(`Bearer ${secret}`);
  return given.length === wanted.length && timingSafeEqual(given, wanted);
}

export async function GET(request: NextRequest) {
  if (request.nextUrl.search) {
    return NextResponse.json({ error: "This address takes no parameters" }, { status: 400, headers: noStore });
  }
  if (!isDatabaseConfigured()) return NextResponse.json({ error: "No air-quality data" }, { status: 404, headers: noStore });
  try {
    const air = await latestAir();
    if (!air) return NextResponse.json({ error: "No air-quality data" }, { status: 404, headers: { "Cache-Control": "public, max-age=60, s-maxage=300" } });
    return NextResponse.json(air, { headers: { "Cache-Control": "public, max-age=300, s-maxage=1800, stale-while-revalidate=1800" } });
  } catch {
    return NextResponse.json({ error: "The air-quality data couldn't be loaded" }, { status: 503, headers: noStore });
  }
}

export async function POST(request: NextRequest) {
  if (!allowed(request.headers.get("authorization"))) {
    return NextResponse.json({ error: "Not allowed" }, { status: 401, headers: noStore });
  }
  if (!isDatabaseConfigured()) return NextResponse.json({ error: "The database isn't set up" }, { status: 503, headers: noStore });
  const text = await request.text();
  if (text.length > MAX_BYTES) return NextResponse.json({ error: "Too large" }, { status: 413, headers: noStore });
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: "Not JSON" }, { status: 400, headers: noStore });
  }
  const air = checkAirUpload(body);
  if (!air) return NextResponse.json({ error: "Not a valid air-quality forecast" }, { status: 400, headers: noStore });
  await saveAir(air);
  return NextResponse.json({ saved: air.run, days: air.days.length }, { headers: noStore });
}
