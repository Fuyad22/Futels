import { getRoute } from "@/lib/api/route";

// GET /api/v1/climate/air?district=dhaka: PM2.5 forecast and level.
export const maxDuration = 20;
const route = getRoute("get_air_quality");
export const { GET, OPTIONS } = route;
