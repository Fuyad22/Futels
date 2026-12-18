import { getRoute } from "@/lib/api/route";

// GET /api/v1/agriculture/market-prices: today's Dhaka food prices from DAM.
export const maxDuration = 30;
const route = getRoute("get_market_prices");
export const { GET, OPTIONS } = route;
