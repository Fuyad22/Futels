import { postRoute } from "@/lib/api/route";

// POST /api/v1/shield/check {"text": "…", "lang": "bn"}: Futels Shield's scam check of a message or link.
export const maxDuration = 10;
const route = postRoute("check_scam");
export const { POST, OPTIONS } = route;
