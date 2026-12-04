import "server-only";
import { DISTRICTS, type District } from "./districts";
import type { ClimateData, DayForecast, DistrictClimate } from "./types";

// Futels Climate's data: MET Norway's Locationforecast (free, commercial use allowed, CC BY 4.0 / NLOD 2.0,
// credit "Data from MET Norway" on the page). Their terms: a User-Agent that names the app and links to the
// company, coordinates to at most 4 decimals, under 20 requests a second, and no repeat before the Expires time.
// The /api/climate response is cached by Vercel's CDN for 30 minutes (MET's own Expires is about that), so one
// refresh is 64 requests at most every half hour per CDN region.
// https://api.met.no/doc/TermsOfService  https://docs.api.met.no/doc/locationforecast/datamodel

const ENDPOINT = "https://api.met.no/weatherapi/locationforecast/2.0/complete";
const USER_AGENT = "FutelsClimate/1.0 https://www.futels.com/futels-climate";
const AT_ONCE = 8;
const TIMEOUT_MS = 10_000;
const DAYS = 7;
/** Bangladesh is UTC+6 all year (no daylight saving). */
const DHAKA_OFFSET_MS = 6 * 3600_000;

type Step = {
  time: string;
  data: {
    instant: { details: Record<string, number | undefined> };
    next_1_hours?: { summary: { symbol_code: string }; details: { precipitation_amount?: number } };
    next_6_hours?: {
      summary: { symbol_code: string };
      details: { precipitation_amount?: number; air_temperature_max?: number; air_temperature_min?: number };
    };
  };
};
type MetResponse = { properties: { meta: { updated_at: string }; timeseries: Step[] } };

/** "2026-12-05", the calendar day in Bangladesh of a moment. */
const dhakaDate = (ms: number) => new Date(ms + DHAKA_OFFSET_MS).toISOString().slice(0, 10);
const dhakaHour = (ms: number) => new Date(ms + DHAKA_OFFSET_MS).getUTCHours();

/** How much a weather symbol says about the day, so a day is shown by its most notable daytime weather. */
function weight(symbol: string): number {
  if (symbol.includes("thunder")) return 6;
  if (symbol.startsWith("heavy")) return 5;
  if (symbol.includes("rain") || symbol.includes("sleet") || symbol.includes("snow")) return symbol.startsWith("light") ? 3 : 4;
  if (symbol.startsWith("fog")) return 2.5;
  if (symbol.startsWith("cloudy")) return 2;
  if (symbol.startsWith("partlycloudy")) return 1;
  if (symbol.startsWith("fair")) return 0.5;
  return 0;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** One district's forecast, turned into "now" and seven Bangladesh calendar days. Exported for the tests. */
export function summarise(json: MetResponse): Omit<DistrictClimate, "key"> {
  const steps = json.properties.timeseries;
  const first = steps[0].data;
  const now = {
    temp: round1(first.instant.details.air_temperature ?? NaN),
    feels: round1(first.instant.details.apparent_air_temperature ?? first.instant.details.air_temperature ?? NaN),
    humidity: Math.round(first.instant.details.relative_humidity ?? NaN),
    wind: Math.round((first.instant.details.wind_speed ?? 0) * 3.6),
    symbol: first.next_1_hours?.summary.symbol_code ?? first.next_6_hours?.summary.symbol_code ?? "cloudy",
  };

  const days = new Map<string, { max: number; min: number; rain: number; wind: number; symbol: string; symbolWeight: number; hours: number }>();
  const day = (date: string) => {
    let d = days.get(date);
    if (!d) days.set(date, (d = { max: -Infinity, min: Infinity, rain: 0, wind: 0, symbol: "", symbolWeight: -1, hours: 0 }));
    return d;
  };
  let rainCoveredUntil = 0;
  for (const step of steps) {
    const t = Date.parse(step.time);
    const { instant, next_1_hours: h1, next_6_hours: h6 } = step.data;
    const d = day(dhakaDate(t));
    d.hours++;
    const temp = instant.details.air_temperature;
    if (temp !== undefined) {
      d.max = Math.max(d.max, temp);
      d.min = Math.min(d.min, temp);
    }
    if (instant.details.wind_speed !== undefined) d.wind = Math.max(d.wind, instant.details.wind_speed * 3.6);
    if (h6) {
      // The 6-hour max/min also catch the peaks between the 6-hourly steps further ahead.
      const mid = day(dhakaDate(t + 3 * 3600_000));
      if (h6.details.air_temperature_max !== undefined) mid.max = Math.max(mid.max, h6.details.air_temperature_max);
      if (h6.details.air_temperature_min !== undefined) mid.min = Math.min(mid.min, h6.details.air_temperature_min);
      // The day's picture: the most notable 6 hours that start in daylight (6 am or noon).
      const hour = dhakaHour(t);
      if ((hour === 6 || hour === 12) && weight(h6.summary.symbol_code) > mid.symbolWeight) {
        mid.symbol = h6.summary.symbol_code;
        mid.symbolWeight = weight(h6.summary.symbol_code);
      }
    }
    // Rain: hour by hour while the forecast is hourly, then 6 hours at a time, never counting an hour twice.
    if (t >= rainCoveredUntil) {
      if (h1?.details.precipitation_amount !== undefined) {
        d.rain += h1.details.precipitation_amount;
        rainCoveredUntil = t + 3600_000;
      } else if (h6?.details.precipitation_amount !== undefined) {
        day(dhakaDate(t + 3 * 3600_000)).rain += h6.details.precipitation_amount;
        rainCoveredUntil = t + 6 * 3600_000;
      }
    }
  }

  const today = dhakaDate(Date.parse(steps[0].time));
  const out: DayForecast[] = [];
  for (const [date, d] of [...days.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    if (date < today || out.length >= DAYS || !Number.isFinite(d.max)) continue;
    // Late in the evening only a few hours of today are left; its "high" would just be the night, so skip it.
    if (date === today && d.hours < 6) continue;
    out.push({
      date,
      max: round1(d.max),
      min: round1(d.min),
      rain: round1(d.rain),
      wind: Math.round(d.wind),
      symbol: d.symbol || now.symbol,
    });
  }
  return { now, days: out };
}

async function fetchDistrict(district: District): Promise<{ data: Omit<DistrictClimate, "key">; updatedAt: string }> {
  const url = `${ENDPOINT}?lat=${district.lat.toFixed(4)}&lon=${district.lon.toFixed(4)}`;
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
        signal: AbortSignal.timeout(TIMEOUT_MS),
        cache: "no-store", // the CDN caches the finished /api/climate answer instead
      });
      if (res.status === 429 || res.status === 403) throw new Error(`MET Norway answered ${res.status}`);
      if (!res.ok) throw new Error(`MET Norway answered ${res.status}`);
      const json = (await res.json()) as MetResponse;
      return { data: summarise(json), updatedAt: json.properties.meta.updated_at };
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

/** All 64 districts, 8 requests at a time. Districts that fail are listed in `missing`. */
export async function loadClimate(): Promise<ClimateData> {
  const districts: DistrictClimate[] = [];
  const missing: string[] = [];
  let modelRun = "";
  const queue = [...DISTRICTS];
  async function worker() {
    for (let next = queue.shift(); next; next = queue.shift()) {
      try {
        const { data, updatedAt } = await fetchDistrict(next);
        districts.push({ key: next.key, ...data });
        if (updatedAt > modelRun) modelRun = updatedAt;
      } catch {
        missing.push(next.key);
      }
    }
  }
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
  const order = new Map(DISTRICTS.map((d, i) => [d.key, i]));
  districts.sort((a, b) => order.get(a.key)! - order.get(b.key)!);
  return { fetchedAt: new Date().toISOString(), modelRun, districts, missing };
}
