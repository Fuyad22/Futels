import { getRoute } from "@/lib/api/route";

// GET /api/v1/climate/districts: the 64 districts and their keys. Paid API (lib/api).
export const maxDuration = 10;
const route = getRoute("list_districts");
export const { GET, OPTIONS } = route;
