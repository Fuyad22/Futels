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

/** One month's 1991-2020 normal for a district (public/data/climate-normals.json, from CRU TS). */
export type MonthNormal = {
  /** °C, the average daytime high (the mean of each day's maximum). */
  hi: number;
  /** °C, the average night low. */
  lo: number;
  /** mm of rain in an average year's month. */
  rain: number;
  /** Days with 1 mm of rain or more, in an average year's month. */
  wet: number;
};

export type DistrictNormals = {
  /** January to December. */
  months: MonthNormal[];
  /** Each year's average temperature, °C, from `years[0]` to `years[1]`. */
  temp: number[];
  /** Each year's total rain, mm. */
  rain: number[];
};

export type ClimateNormals = {
  source: string;
  /** The normals' period, [1991, 2020]. */
  normals: [number, number];
  /** The years in `temp` and `rain`, e.g. [1981, 2023]. */
  years: [number, number];
  built: string;
  districts: Record<string, DistrictNormals>;
};

/** The shape of /api/climate/air: the CAMS air-quality forecast, sent once or twice a day by scripts/fetch-air-quality.py. */
export type AirData = {
  source: string;
  /** The CAMS forecast run (ISO, 00 or 12 UTC). */
  run: string;
  /** When the script fetched it (ISO). */
  fetchedAt: string;
  /** Calendar days in Bangladesh, "2026-12-06". */
  days: string[];
  /** Per district: PM2.5 in µg/m³, the average over each day in `days`. */
  districts: Record<string, { pm25: number[] }>;
};
