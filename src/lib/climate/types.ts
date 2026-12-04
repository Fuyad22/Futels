// The shape of /api/climate, shared by the server (lib/climate/met.ts) and the dashboard in the browser.

export type DayForecast = {
  /** The calendar day in Bangladesh, "2026-12-05". */
  date: string;
  /** °C */
  max: number;
  min: number;
  /** mm over the day */
  rain: number;
  /** strongest wind in the forecast steps, km/h */
  wind: number;
  /** MET Norway symbol code, e.g. "partlycloudy_day", "lightrain", "rainandthunder". */
  symbol: string;
};

export type DistrictClimate = {
  key: string;
  now: { temp: number; feels: number; humidity: number; wind: number; symbol: string };
  days: DayForecast[];
};

export type ClimateData = {
  /** When Futels fetched the forecast (ISO). */
  fetchedAt: string;
  /** When MET Norway last updated it (ISO). */
  modelRun: string;
  districts: DistrictClimate[];
  /** Districts whose forecast couldn't be fetched this time. */
  missing: string[];
};
