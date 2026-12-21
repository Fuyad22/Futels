import { NextResponse } from "next/server";
import { CORS, preflight } from "@/lib/api/guard";
import { API_PLANS } from "@/lib/api/plans";
import { PATHS } from "@/lib/api/paths";
import { OPERATIONS } from "@/lib/api/services";

// GET /api/v1: what the Futels API offers. No key needed for this one; every other address needs a paid key.


export const dynamic = "force-static";

export function GET() {
  return NextResponse.json(
    {
      name: "Futels API",
      version: "1",
      docs: "https://www.futels.com/developers/docs",
      auth: "Authorization: Bearer ftl_live_… (keys come with a paid plan)",
      ai_connector: "https://www.futels.com/api/mcp",
      endpoints: [
        ...OPERATIONS.map((op) => ({ endpoint: PATHS[op.tool], title: op.title, units: op.units, description: op.description })),
        { endpoint: "GET /api/v1/usage", title: "Your usage", units: 0, description: "Your plan and the units used today and on the last 30 days." },
      ],
      plans: API_PLANS.map((p) => ({ id: p.id, name: p.name, units_per_day: p.daily, calls_per_second: p.perSecond, price_bdt_per_month: p.priceBdt })),
    },
    { headers: { ...CORS, "Cache-Control": "public, max-age=3600" } },
  );
}

export const OPTIONS = preflight;
