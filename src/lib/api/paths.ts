// The REST address of each API operation (lib/api/services.ts), for the index at /api/v1 and the docs page.

export const PATHS: Record<string, string> = {
  list_districts: "GET /api/v1/climate/districts",
  find_places: "GET /api/v1/climate/places?q=",
  get_weather: "GET /api/v1/climate/forecast?place=",
  get_air_quality: "GET /api/v1/climate/air?district=",
  check_scam: "POST /api/v1/shield/check",
  check_website_security: "POST /api/v1/security/scan",
  search_books: "GET /api/v1/library/books?q=",
  search_bangla_classics: "GET /api/v1/library/bangla?q=",
  search_papers: "GET /api/v1/library/papers?q=",
  get_market_prices: "GET /api/v1/agriculture/market-prices",
};
