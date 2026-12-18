import { getRoute } from "@/lib/api/route";

// GET /api/v1/library/bangla?q=…: Bangla classics on Wikisource.
export const maxDuration = 30;
const route = getRoute("search_bangla_classics");
export const { GET, OPTIONS } = route;
