import { NextResponse, type NextRequest } from "next/server";
import { isDatabaseConfigured } from "@/lib/mongodb";
import { checkSite } from "@/lib/site-watch-run";
import { claimDueSite, countDueSites } from "@/lib/site-watch-store";

// Run by Vercel Cron once a day (vercel.json, 8:30 am in Bangladesh): checks the customers' websites whose turn it is
// (Guard every day, Watch every week; lib/site-watch.ts) and emails the owner when something needs attention. Vercel
// calls it with "Authorization: Bearer <CRON_SECRET>"; anyone else is refused.

export const maxDuration = 60;
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store" };
const AT_ONCE = 8;
/** No new site is started after this, so the slowest one (~35 s) still finishes in time. */
const START_UNTIL_MS = 20_000;

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Not allowed" }, { status: 401, headers: noStore });
  }
  if (!isDatabaseConfigured()) return NextResponse.json({ skipped: "no database" }, { headers: noStore });

  const started = Date.now();
  const due = new Date(started);
  const counts = { checked: 0, emailed: 0, emailFailed: 0, notOpening: 0, failed: 0 };
  const worker = async () => {
    while (Date.now() - started < START_UNTIL_MS) {
      const site = await claimDueSite(due);
      if (!site) return;
      try {
        const last = await checkSite(site);
        counts.checked++;
        if (last.emailed === "sent") counts.emailed++;
        if (last.emailed === "failed") counts.emailFailed++;
        if (last.outcome === "down") counts.notOpening++;
      } catch (error) {
        counts.failed++;
        console.error(`Website watch: couldn't check ${site.host}`, error);
      }
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));

  // Sites that didn't fit go first tomorrow. If this keeps happening, the job needs to run more often.
  const left = await countDueSites(due);
  if (left) console.warn(`Website watch: ${left} site(s) still waiting for a check`);
  return NextResponse.json({ ...counts, left }, { headers: noStore });
}
