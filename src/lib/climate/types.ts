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

export type NowWeather = { temp: number; feels: number; humidity: number; wind: number; symbol: string };

/** One hour of the forecast: the weather at `time` (ISO), and the picture for the hour that follows. */
export type HourForecast = NowWeather & { time: string };

export type DistrictClimate = {
  key: string;
  /** The first forecast hour. It ages with the caches: show nowAt(…) from now.ts instead. */
  now: NowWeather;
  /** The coming hours, from `now` on: 4 in /api/climate, 24 in /api/climate/place/…. */
  hours?: HourForecast[];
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

/** A place the forecast can be given for: a union, a paurashava, a city area, or a district (its town). */
export type ClimatePlace = {
  /** "u2433" (union), "p12" (paurashava), "c7" (city area), or the district's key. Permanent. */
  id: string;
  kind: "union" | "paurashava" | "city" | "district";
  bn: string;
  en: string;
  /** The upazila or city it is in; null for a district. */
  upazila: { bn: string; en: string } | null;
  /** The district's key. */
  district: string;
  lat: number;
  lon: number;
};

/** A place someone has chosen: enough to name it before its forecast has come. */
export type ChosenPlace = Pick<ClimatePlace, "id" | "kind" | "bn" | "en" | "upazila" | "district">;

/** The place the Climate page starts with, as this browser keeps it. */
export type KeptPlace = ChosenPlace & {
  /** Found from the device's location, and kept up with it; without this it was picked by hand and stays. */
  auto?: boolean;
  /** Where the device was when the place was looked up (rounded to about 100 m), to see whether it has moved. */
  at?: [lat: number, lon: number];
  /** When the location was last read (ms). */
  seen?: number;
};

/** The shape of public/data/bd-unions.json, the pickers' list: district key, then its upazilas and cities. */
export type PlaceList = {
  source: string;
  districts: Record<string, [bn: string, en: string, places: [id: string, bn: string, en: string, kind?: "p" | "c"][]][]>;
};

/** The shape of /api/climate/place/…: one place's forecast. */
export type PlaceClimate = Omit<DistrictClimate, "key"> & {
  fetchedAt: string;
  modelRun: string;
  /** With the height of the ground there (m), which MET Norway's temperatures are worked out for. */
  place: ClimatePlace & { height: number };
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
