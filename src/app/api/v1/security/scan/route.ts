import { postRoute } from "@/lib/api/route";

// POST /api/v1/security/scan {"url": "yourshop.com"}: Futels Security's outside check of a website (20 units).
export const maxDuration = 60;
const route = postRoute("check_website_security");
export const { POST, OPTIONS } = route;
