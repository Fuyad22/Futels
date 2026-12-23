import "server-only";
import { DISTRICTS } from "./districts";
import type { ClimateData, DayForecast, DistrictClimate, HourForecast, NowWeather } from "./types";

// Futels Climate's data: MET Norway's Locationforecast (free, commercial use allowed, CC BY 4.0 / NLOD 2.0,
// credit "Data from MET Norway" on the page). Their terms: a User-Agent that names the app and links to the
// company, coordinates to at most 4 decimals, under 20 requests a second, and no repeat before the Expires time.
// The /api/climate response is cached by Vercel's CDN for 30 minutes (MET's own Expires is about that), so one
// refresh is 64 requests at most every half hour per CDN region. A union's forecast (place.ts) is one request, kept
// until MET's own Expires.
// The model works in squares of 0.1 degree (about 10 km), and MET corrects the temperature for the height of the
// ground at the exact point, about 0.6 °C per 100 m. So each place is asked for at its own point, not its square's.
// https://api.met.no/doc/TermsOfService  https://docs.api.met.no/doc/locationforecast/datamodel

const ENDPOINT = "https://api.met.no/weatherapi/locationforecast/2.0/complete";
const USER_AGENT = "FutelsClimate/1.0 https://www.futels.com/futels-climate";
const AT_ONCE = 8;
/** Starting at most one request every 60 ms keeps this server under MET's 20 a second. */
const SPACING_MS = 60;
/** With this much waiting in line, new requests are refused instead. */
const LONGEST_LINE_MS = 6_000;
const TIMEOUT_MS = 10_000;
const DAYS = 7;
/** Hours sent per district: enough for a right "now" while the answer sits in the caches and on an open page. */
const DISTRICT_HOURS = 4;
/** Hours sent for one place: a phone without internet still shows the right "now" for a day. */
export const PLACE_HOURS = 24;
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
export type MetResponse = { geometry?: { coordinates: number[] }; properties: { meta: { updated_at: string }; timeseries: Step[] } };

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

function weatherAt({ data }: Step): NowWeather {
  const { instant: { details }, next_1_hours: h1, next_6_hours: h6 } = data;
  return {
    temp: round1(details.air_temperature ?? NaN),
    feels: round1(details.apparent_air_temperature ?? details.air_temperature ?? NaN),
    humidity: Math.round(details.relative_humidity ?? NaN),
    wind: Math.round((details.wind_speed ?? 0) * 3.6),
    symbol: h1?.summary.symbol_code ?? h6?.summary.symbol_code ?? "cloudy",
  };
}

/** One point's forecast, turned into "now", the coming hours and seven Bangladesh calendar days. Exported for the tests. */
export function summarise(json: MetResponse, hourCount = DISTRICT_HOURS): Omit<DistrictClimate, "key"> {
  const steps = json.properties.timeseries;
  const now = weatherAt(steps[0]);
  // Only while the forecast is hour by hour (about two and a half days); further ahead it moves in 6-hour steps.
  const hours: HourForecast[] = steps.slice(0, hourCount).filter((s) => s.data.next_1_hours).map((s) => ({ time: s.time, ...weatherAt(s) }));

  // Each day's high is its daytime peak (6 am to 6 pm); its low is the night that follows (6 pm to 8 am),
  // as forecasts on TV give "today's high, tonight's low". A high is only given while today's afternoon is still
  // ahead (before 2 pm), so in the evening it is never the evening temperature passed off as the day's high.
  type Acc = { max: number; min: number; rain: number; wind: number; day: string; dayW: number; night: string; nightW: number };
  const days = new Map<string, Acc>();
  const acc = (date: string) => {
    let d = days.get(date);
    if (!d) days.set(date, (d = { max: -Infinity, min: Infinity, rain: 0, wind: 0, day: "", dayW: -1, night: "", nightW: -1 }));
    return d;
  };
  const prev = (date: string) => new Date(Date.parse(`${date}T00:00:00Z`) - 86400_000).toISOString().slice(0, 10);
  /** The day whose night an hour belongs to: 6 pm–midnight is that day's night, midnight–8 am the day before's. */
  const nightOf = (ms: number) => (dhakaHour(ms) >= 18 ? dhakaDate(ms) : dhakaHour(ms) < 8 ? prev(dhakaDate(ms)) : null);
  const isDaytime = (ms: number) => dhakaHour(ms) >= 6 && dhakaHour(ms) < 18;
  const daySymbol = (date: string, symbol: string) => {
    const d = acc(date);
    if (weight(symbol) > d.dayW) { d.day = symbol; d.dayW = weight(symbol); }
  };
  const nightSymbol = (date: string, symbol: string) => {
    const d = acc(date);
    if (weight(symbol) > d.nightW) { d.night = symbol; d.nightW = weight(symbol); }
  };

  let rainCoveredUntil = 0;
  for (const step of steps) {
    const t = Date.parse(step.time);
    const { instant, next_1_hours: h1, next_6_hours: h6 } = step.data;
    const date = dhakaDate(t);
    const temp = instant.details.air_temperature;
    if (temp !== undefined) {
      if (isDaytime(t)) acc(date).max = Math.max(acc(date).max, temp);
      const night = nightOf(t);
      if (night) acc(night).min = Math.min(acc(night).min, temp);
    }
    if (instant.details.wind_speed !== undefined) acc(date).wind = Math.max(acc(date).wind, instant.details.wind_speed * 3.6);
    if (h1 && isDaytime(t)) daySymbol(date, h1.summary.symbol_code);
    if (h1 && nightOf(t)) nightSymbol(nightOf(t)!, h1.summary.symbol_code);
    if (h6) {
      // The 6-hour periods that start at 6 am or noon are daytime; at 6 pm or midnight, night. Their max and min
      // also catch the peaks between the 6-hourly steps further ahead.
      const hour = dhakaHour(t);
      if (hour === 6 || hour === 12) {
        if (h6.details.air_temperature_max !== undefined) acc(date).max = Math.max(acc(date).max, h6.details.air_temperature_max);
        daySymbol(date, h6.summary.symbol_code);
      } else if (hour === 18 || hour === 0) {
        const night = hour === 18 ? date : prev(date);
        if (h6.details.air_temperature_min !== undefined) acc(night).min = Math.min(acc(night).min, h6.details.air_temperature_min);
        nightSymbol(night, h6.summary.symbol_code);
      }
    }
    // Rain: hour by hour while the forecast is hourly, then 6 hours at a time, never counting an hour twice.
    if (t >= rainCoveredUntil) {
      if (h1?.details.precipitation_amount !== undefined) {
        acc(date).rain += h1.details.precipitation_amount;
        rainCoveredUntil = t + 3600_000;
      } else if (h6?.details.precipitation_amount !== undefined) {
        acc(dhakaDate(t + 3 * 3600_000)).rain += h6.details.precipitation_amount;
        rainCoveredUntil = t + 6 * 3600_000;
      }
    }
  }

  const t0 = Date.parse(steps[0].time);
  const today = dhakaDate(t0);
  const afternoonAhead = dhakaHour(t0) < 14;
  // Today keeps its daytime weather (the hours of daylight still ahead) until 6 pm; only then does it show the night.
  const evening = dhakaHour(t0) >= 18;
  const out: DayForecast[] = [];
  for (const [date, d] of [...days.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    if (date < today || out.length >= DAYS) continue;
    const max = Number.isFinite(d.max) && (date > today || afternoonAhead) ? round1(d.max) : null;
    const min = Number.isFinite(d.min) ? round1(d.min) : null;
    if (max === null && min === null) continue;
    const night = !d.day || (date === today && evening && d.night !== "");
    const symbol = (night ? d.night : d.day) || d.day || d.night || now.symbol;
    // After sunset (about 5 pm in winter) MET Norway already draws the last daytime hour as night. For today that is
    // what is still ahead; a coming day is drawn as a day.
    const dark = night || (date === today && symbol.endsWith("_night"));
    out.push({
      date,
      max,
      min,
      rain: round1(d.rain),
      wind: Math.round(d.wind),
      symbol: dark ? symbol : symbol.replace("_night", "_day"),
      night: dark || undefined,
    });
  }
  return { now, hours, days: out };
}

let nextStart = 0;
/** Waits for this request's turn in line (by a clock that never jumps, unlike the time of day). */
async function turn() {
  const now = performance.now();
  const at = Math.max(now, nextStart);
  if (at - now > LONGEST_LINE_MS) throw new Error("Too many forecasts are being fetched at once");
  nextStart = at + SPACING_MS;
  if (at > now) await new Promise((done) => setTimeout(done, at - now));
}

/**
 * MET Norway's forecast for one point, and until when it must not be asked for again (ms). With `since`, the
 * Last-Modified of an earlier answer, `json` is null when nothing has changed.
 */
export async function fetchPoint(point: { lat: number; lon: number }, since?: string | null): Promise<{ json: MetResponse | null; expires: number; lastModified: string | null }> {
  const url = `${ENDPOINT}?lat=${point.lat.toFixed(4)}&lon=${point.lon.toFixed(4)}`;
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      await turn();
      const res = await fetch(url, {
        headers: { "User-Agent": USER_AGENT, Accept: "application/json", ...(since ? { "If-Modified-Since": since } : {}) },
        signal: AbortSignal.timeout(TIMEOUT_MS),
        cache: "no-store", // the CDN caches the finished answer instead
      });
      const same = res.status === 304 && Boolean(since);
      if (!res.ok && !same) throw new Error(`MET Norway answered ${res.status}`);
      return {
        json: same ? null : ((await res.json()) as MetResponse),
        expires: Date.parse(res.headers.get("expires") ?? "") || 0,
        lastModified: res.headers.get("last-modified") ?? since ?? null,
      };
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
        const json = (await fetchPoint(next)).json!;
        districts.push({ key: next.key, ...summarise(json) });
        const updatedAt = json.properties.meta.updated_at;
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
