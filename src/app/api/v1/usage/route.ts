import { NextResponse, type NextRequest } from "next/server";
import { CORS, errorResponse, guard, preflight } from "@/lib/api/guard";
import { resetsAt, usageDay } from "@/lib/api/plans";
import { usageForKey } from "@/lib/api/store";

// GET /api/v1/usage: the caller's own plan and how many units it used today and on the last 30 days. Free (0 units).
export async function GET(request: NextRequest) {
  const allowed = await guard(request.headers, 0);
  if ("error" in allowed) return errorResponse(allowed.error, allowed.headers);
  const days = await usageForKey(allowed.key.id, 30).catch(() => []);
  const today = days.find((d) => d.day === usageDay())?.units ?? 0;
  return NextResponse.json(
    {
      plan: { id: allowed.plan.id, name: allowed.plan.name, units_per_day: allowed.plan.daily, calls_per_second: allowed.plan.perSecond },
      paid_until: allowed.key.paidUntil?.toISOString() ?? null,
      today: { day: usageDay(), units: today, remaining: Math.max(0, allowed.plan.daily - today), resets_at: new Date(resetsAt() * 1000).toISOString() },
      last_30_days: days,
    },
    { headers: { ...CORS, ...allowed.headers, "Cache-Control": "private, no-store" } },
  );
}

export const OPTIONS = preflight;
