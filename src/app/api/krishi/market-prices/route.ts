import { NextResponse, type NextRequest } from "next/server";
import { getMarketPrices, lastProblem } from "@/lib/krishi/market-prices";

// Futels Agriculture's "আজকের বাজারদর": the Department of Agricultural Marketing's daily Dhaka retail and wholesale
// prices (lib/krishi/market-prices.ts), for the farmer app at /futels-agriculture/app and its Android build. One answer
// for everyone with no parameters, so Vercel's CDN keeps one copy: 3 hours, and served for a day longer while a fresh
// one is fetched. A failure is never cached, so the app keeps showing the copy it saved, with that copy's date.
//
// The Android app calls this from outside the site, so any origin may read it (it's public data, with no cookies).

export const maxDuration = 30;

const open = { "Access-Control-Allow-Origin": "*" };

export async function GET(request: NextRequest) {
  if (request.nextUrl.search) {
    return NextResponse.json({ error: "This address takes no parameters" }, { status: 400, headers: { ...open, "Cache-Control": "no-store" } });
  }
  const data = await getMarketPrices();
  if (!data) {
    return NextResponse.json({ error: "Today's prices couldn't be loaded", reason: lastProblem }, { status: 503, headers: { ...open, "Cache-Control": "no-store" } });
  }
  return NextResponse.json(data, {
    headers: { ...open, "Cache-Control": "public, max-age=1800, s-maxage=10800, stale-while-revalidate=86400" },
  });
}
