import { NextResponse, type NextRequest } from "next/server";
import { airAlert, alertId, dhakaDate, isNewAlert, strongestAlerts, warningMessage } from "@/lib/climate/alerts";
import { latestAir } from "@/lib/climate/air-store";
import { ENOUGH, getClimate } from "@/lib/climate/cache";
import { sendPush, vapidPublicKey } from "@/lib/climate/push";
import { allClimatePush, markClimatePushSent, removeClimatePush, type ClimatePushDoc } from "@/lib/climate/push-store";
import { isDatabaseConfigured } from "@/lib/mongodb";

// Run by Vercel Cron once a day (vercel.json, 7 am in Bangladesh): for every browser that turned on Futels Climate's
// warnings, check its district's next 3 days against Futels' levels (and the air-quality forecast: very unhealthy or
// hazardous PM2.5, from /api/climate/air's store) and send one notification with any warning it
// hasn't been sent before (the same kind on the same day is sent again only if it gets stronger). Vercel calls it
// with "Authorization: Bearer <CRON_SECRET>"; anyone else is refused.

export const maxDuration = 60;
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store" };

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Not allowed" }, { status: 401, headers: noStore });
  }
  if (!isDatabaseConfigured() || !vapidPublicKey()) {
    return NextResponse.json({ skipped: "notifications are not set up" }, { headers: noStore });
  }

  const climate = await getClimate().catch(() => null);
  // A partial or failed forecast sends nothing: better no warning than one built on missing data.
  if (!climate || climate.districts.length < ENOUGH) {
    return NextResponse.json({ error: "The forecast couldn't be loaded" }, { status: 503, headers: noStore });
  }
  const byKey = new Map(climate.districts.map((d) => [d.key, d]));
  // Air quality is a bonus: if it can't be loaded, the weather warnings still go out.
  const air = await latestAir().catch(() => null);
  const today = dhakaDate(Date.now());

  const subs = await allClimatePush();
  const counts = { browsers: subs.length, sent: 0, nothingNew: 0, gone: 0, failed: 0 };

  const handle = async (sub: ClimatePushDoc) => {
    const district = byKey.get(sub.district);
    if (!district) return;
    const airWarning = airAlert(air, sub.district, today);
    const fresh = [...strongestAlerts(district), ...(airWarning ? [airWarning] : [])].filter((a) => isNewAlert(a, sub.sent));
    if (!fresh.length) {
      counts.nothingNew++;
      return;
    }
    const message = warningMessage(sub.district, fresh, sub.lang);
    const result = await sendPush(
      { endpoint: sub.endpoint, keys: sub.keys },
      { ...message, url: sub.lang === "bn" ? "/futels-climate" : "/en/futels-climate", tag: `futels-climate-${sub.district}` },
    );
    if (result === "ok") {
      counts.sent++;
      await markClimatePushSent(sub.endpoint, fresh.map(alertId));
    } else if (result === "gone") {
      counts.gone++;
      await removeClimatePush(sub.endpoint);
    } else counts.failed++;
  };

  // A few at a time, so a slow push service doesn't hold up everyone else.
  let next = 0;
  const worker = async () => {
    while (next < subs.length) await handle(subs[next++]).catch(() => counts.failed++);
  };
  await Promise.all(Array.from({ length: 10 }, worker));

  return NextResponse.json(counts, { headers: noStore });
}
