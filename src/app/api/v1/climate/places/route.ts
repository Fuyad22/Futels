import { getRoute } from "@/lib/api/route";

// GET /api/v1/climate/places?q=taltali: unions, paurashavas and city areas by name, with the ids for climate/forecast.
export const maxDuration = 30;
const route = getRoute("find_places");
export const { GET, OPTIONS } = route;
