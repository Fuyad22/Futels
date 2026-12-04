// The shape of /api/climate, shared by the server (lib/climate/met.ts) and the dashboard in the browser.

export type DayForecast = {
  /** The calendar day in Bangladesh, "2026-12-05". */
  date: string;
  /** °C: the daytime high (6 am–6 pm); null for today once the afternoon has passed. */
  max: number | null;
  /** °C: the low of the night that follows (6 pm–8 am). */
  min: number | null;
  /** mm over the day */
  rain: number;
  /** strongest wind in the forecast steps, km/h */
  wind: number;
  /** MET Norway symbol code, e.g. "partlycloudy_day", "lightrain", "rainandthunder". */
  symbol: string;
  /** The symbol is for the night (today, in the evening). */
  night?: boolean;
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
