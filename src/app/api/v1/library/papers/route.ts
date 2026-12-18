import { getRoute } from "@/lib/api/route";

// GET /api/v1/library/papers?q=…&kind=thesis&bangladesh=1: research from OpenAlex.
export const maxDuration = 30;
const route = getRoute("search_papers");
export const { GET, OPTIONS } = route;
