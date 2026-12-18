import { getRoute } from "@/lib/api/route";

// GET /api/v1/climate/forecast?district=sylhet: weather now, the coming days and warnings (all 64 without district).
export const maxDuration = 60;
const route = getRoute("get_weather");
export const { GET, OPTIONS } = route;
