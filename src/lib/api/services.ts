import "server-only";
import { latestAir } from "@/lib/climate/air-store";
import { AIR_LEVELS, airLevel } from "@/lib/climate/air";
import { airAlert, dhakaDate, strongestAlerts } from "@/lib/climate/alerts";
import { ENOUGH, getClimate } from "@/lib/climate/cache";
import { DISTRICTS, DIVISIONS, OLD_SPELLINGS } from "@/lib/climate/districts";
import { nowAt } from "@/lib/climate/now";
import { getPlaceClimate } from "@/lib/climate/place";
import { conditionOf } from "@/lib/climate/sky";
import type { ClimatePlace, DistrictClimate } from "@/lib/climate/types";
import { findPlace, searchPlaces } from "@/lib/climate/unions";
import { getMarketPrices } from "@/lib/krishi/market-prices";
import { SourceError, searchBangla, searchBooks, searchPapers, type PaperKind } from "@/lib/library/sources";
import { isDatabaseConfigured } from "@/lib/mongodb";
import { ScanError, checkText, scanWebsite, type ScanResult } from "@/lib/security-scan";
import { translator } from "@/lib/i18n";
import { ADVICE, analyze } from "@/lib/shield-engine";
import { apiError } from "./guard";
import { COST } from "./plans";

// Everything the Futels API can do, in one list. The REST routes (app/api/v1) and the AI connector (app/api/mcp)
// both run these, so the two always give the same answers and cost the same. Each one checks its own input and
// throws apiError(400, …) for bad input, which costs the caller nothing.

type Input = Record<string, unknown>;

export type Operation = {
  /** The AI connector's tool name. */
  tool: string;
  title: string;
  /** For the AI connector and the docs: what it does and when to use it. */
  description: string;
  units: number;
  /** JSON Schema of the input (the AI connector shows it to the AI; the REST routes read the same names). */
  input: { type: "object"; properties: Record<string, unknown>; required?: string[]; additionalProperties: false };
  run: (input: Input) => Promise<unknown>;
};

// ---------- reading input ----------

function text(input: Input, name: string, { required = false, max = 200 } = {}): string | undefined {
  const value = input[name];
  if (value === undefined || value === null || value === "") {
    if (required) throw apiError(400, "missing_parameter", `'${name}' is required.`);
    return undefined;
  }
  if (typeof value !== "string") throw apiError(400, "bad_parameter", `'${name}' must be text.`);
  const trimmed = value.trim();
  if (required && !trimmed) throw apiError(400, "missing_parameter", `'${name}' is required.`);
  if (trimmed.length > max) throw apiError(400, "bad_parameter", `'${name}' can be at most ${max} characters.`);
  return trimmed || undefined;
}

function flag(input: Input, name: string): boolean {
  const value = input[name];
  return value === true || value === "1" || value === "true";
}

function whole(input: Input, name: string, min: number, max: number, fallback: number): number {
  const value = input[name];
  if (value === undefined || value === null || value === "") return fallback;
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(n) || n < min || n > max) throw apiError(400, "bad_parameter", `'${name}' must be a whole number from ${min} to ${max}.`);
  return n;
}

function oneOf<T extends string>(input: Input, name: string, allowed: readonly T[], fallback: T): T {
  const value = input[name];
  if (value === undefined || value === null || value === "") return fallback;
  if (typeof value !== "string" || !allowed.includes(value as T)) throw apiError(400, "bad_parameter", `'${name}' must be one of: ${allowed.join(", ")}.`);
  return value as T;
}

const LANGS = ["en", "bn"] as const;

/** A district from its key ("chattogram"), English name ("Chittagong" too) or Bangla name. */
export function findDistrict(raw: string) {
  const q = raw.trim().toLowerCase().replace(/\s+/g, " ");
  const key = OLD_SPELLINGS[q] ?? q;
  return DISTRICTS.find((d) => d.key === key || d.en.toLowerCase() === key || d.bn === raw.trim()) ?? null;
}

function districtParam(input: Input, required: boolean) {
  const raw = text(input, "district", { required, max: 40 });
  if (!raw) return null;
  const district = findDistrict(raw);
  if (!district) throw apiError(400, "unknown_district", `No district called '${raw}'. Use a key from /api/v1/climate/districts, e.g. 'dhaka' or 'sylhet'.`);
  return district;
}

// ---------- climate ----------

const noForecast = () => apiError(503, "upstream_failed", "The forecast couldn't be loaded. Please try again in a few minutes.");

async function forecast() {
  let data;
  try {
    data = await getClimate();
  } catch {
    throw noForecast();
  }
  if (data.districts.length < ENOUGH) throw noForecast();
  return data;
}

const AIR_NAMES = ["good", "moderate", "unhealthy_for_sensitive", "unhealthy", "very_unhealthy", "hazardous"] as const;

async function air() {
  if (!isDatabaseConfigured()) return null;
  try {
    return await latestAir();
  } catch {
    return null;
  }
}

const districtInfo = (key: string) => {
  const { en, bn, division, lat, lon } = DISTRICTS.find((x) => x.key === key)!;
  return { key, en, bn, division, lat, lon };
};

/** The weather at this minute, the days that are still ahead and their warnings. Air pollution is known by district. */
function weather(d: Omit<DistrictClimate, "key">, district: string, airData: Awaited<ReturnType<typeof air>>) {
  const at = Date.now(), today = dhakaDate(at);
  const now = nowAt(d, at);
  if (!now) throw noForecast(); // an old answer whose hours are over
  const days = d.days.filter((day) => day.date >= today);
  return {
    now: { ...now, condition: conditionOf(now.symbol) },
    days: days.map((day) => ({ ...day, condition: conditionOf(day.symbol) })),
    warnings: [...strongestAlerts({ days }), ...[airAlert(airData, district, today)].filter((a) => a !== null)],
  };
}

const placeInfo = ({ id, kind, en, bn, upazila, district, lat, lon }: ClimatePlace) => ({ id, kind, en, bn, upazila, district, lat, lon });

const UNITS_NOTE = "Temperatures in °C, rain in mm, wind in km/h. Days are Bangladesh calendar days.";

const climateDistricts: Operation = {
  tool: "list_districts",
  title: "List districts",
  description: "The 64 districts of Bangladesh with their keys, English and Bangla names, division and position. Use a key with the other climate tools.",
  units: COST.basic,
  input: { type: "object", properties: {}, additionalProperties: false },
  run: async () => ({
    districts: DISTRICTS.map(({ key, en, bn, division, lat, lon }) => ({ key, en, bn, division, division_name: DIVISIONS[division].en, lat, lon })),
  }),
};

const MOST_PLACES = 100;

const climatePlaces: Operation = {
  tool: "find_places",
  title: "Find a union",
  description:
    "Finds unions, paurashavas (municipalities) and city areas of Bangladesh by name, in Bangla or English, best match first. Each has an id for get_weather's 'place'. Many unions share a name, so add the upazila or district ('Nishanbaria, Barguna') or give 'district'. With only 'district', lists every place in it.",
  units: COST.basic,
  input: {
    type: "object",
    properties: {
      q: { type: "string", description: "The place's name, e.g. 'Savar', 'নিশানবাড়িয়া', 'Nishanbaria, Barguna'. Its upazila's or district's name works too." },
      district: { type: "string", description: "Only places in this district (key or name)." },
    },
    additionalProperties: false,
  },
  run: async (input) => {
    const q = text(input, "q", { max: 80 });
    const district = districtParam(input, false);
    if (!q && !district) throw apiError(400, "missing_parameter", "Give 'q' (a name), 'district', or both.");
    const found = searchPlaces(q ?? "", district?.key ?? null, q ? MOST_PLACES + 1 : Infinity);
    return { places: found.slice(0, q ? MOST_PLACES : undefined).map(placeInfo), more: Boolean(q) && found.length > MOST_PLACES };
  },
};

const climateForecast: Operation = {
  tool: "get_weather",
  title: "Weather forecast",
  description:
    "The weather right now and the forecast for the coming days for one union, paurashava or city area of Bangladesh ('place', an id from find_places), one district's town ('district'), or all 64 districts when neither is given, with any heat, cold, heavy rain, wind or air-pollution warnings for the next 3 days. Data from MET Norway, refreshed about every 30 minutes. When someone names a union, village area or upazila, look it up with find_places first.",
  units: COST.basic,
  input: {
    type: "object",
    properties: {
      place: { type: "string", description: "A place id from find_places, e.g. 'u2433', for that union's own weather. Not together with 'district'." },
      district: { type: "string", description: "District key or name, e.g. 'dhaka', 'Sylhet', 'চট্টগ্রাম', for its town. Leave out both for all 64 districts." },
    },
    additionalProperties: false,
  },
  run: async (input) => {
    const id = text(input, "place", { max: 40 });
    const district = districtParam(input, false);
    if (id && district) throw apiError(400, "bad_parameter", "Give 'place' or 'district', not both.");
    const source = { source: "MET Norway (api.met.no), via Futels Climate" };
    if (id) {
      const place = findPlace(id.toLowerCase());
      if (!place) throw apiError(400, "unknown_place", `No place with the id '${id}'. Find ids at /api/v1/climate/places?q=…`);
      const [data, airData] = await Promise.all([getPlaceClimate(place).then((x) => x.data, () => null), air()]);
      if (!data) throw noForecast();
      return {
        ...source,
        fetched_at: data.fetchedAt,
        model_run: data.modelRun,
        units: UNITS_NOTE,
        place: { ...placeInfo(place), height_m: data.place.height },
        district: districtInfo(place.district),
        ...weather(data, place.district, airData),
      };
    }
    const [data, airData] = await Promise.all([forecast(), air()]);
    const pick = district ? data.districts.filter((d) => d.key === district.key) : data.districts;
    if (district && !pick.length) throw apiError(503, "upstream_failed", `The forecast for ${district.en} couldn't be loaded just now. Please try again shortly.`);
    const items = pick.map((d) => ({ district: districtInfo(d.key), ...weather(d, d.key, airData) }));
    return { ...source, fetched_at: data.fetchedAt, model_run: data.modelRun, units: UNITS_NOTE, ...(district ? items[0] : { districts: items }) };
  },
};

const climateAir: Operation = {
  tool: "get_air_quality",
  title: "Air quality",
  description: "The PM2.5 air-pollution forecast (daily average, µg/m³) for one district of Bangladesh or all 64, with a level from 'good' to 'hazardous' (US EPA 2024 scale). Data from the Copernicus Atmosphere Monitoring Service (CAMS).",
  units: COST.basic,
  input: {
    type: "object",
    properties: { district: { type: "string", description: "District key or name. Leave out for all 64 districts." } },
    additionalProperties: false,
  },
  run: async (input) => {
    const district = districtParam(input, false);
    const data = await air();
    if (!data) throw apiError(503, "upstream_failed", "The air-quality forecast isn't available right now. Please try again later.");
    const keys = district ? [district.key] : Object.keys(data.districts);
    const items = keys
      .filter((key) => data.districts[key])
      .map((key) => {
        const info = DISTRICTS.find((x) => x.key === key);
        return {
          district: { key, en: info?.en ?? key, bn: info?.bn ?? key },
          days: data.days.map((date, i) => {
            const pm25 = data.districts[key].pm25[i];
            return { date, pm25, level: AIR_NAMES[airLevel(pm25)] };
          }),
        };
      });
    return {
      source: "Copernicus Atmosphere Monitoring Service (CAMS), via Futels Climate",
      run: data.run,
      fetched_at: data.fetchedAt,
      scale: { levels: AIR_NAMES, upper_limits_ug_m3: AIR_LEVELS.slice(0, -1) },
      ...(district ? items[0] ?? { district: { key: district.key }, days: [] } : { districts: items }),
    };
  },
};

// ---------- Shield ----------

const shieldCheck: Operation = {
  tool: "check_scam",
  title: "Scam check (Futels Shield)",
  description:
    "Checks a text message, chat message or link for the signs of scams common in Bangladesh: fake bKash/Nagad/bank pages, requests for a PIN or OTP, prize and 'wrong transfer' stories, hidden links. Returns 'safe', 'suspicious' or 'dangerous' with the reasons, in Bangla and English. A helper, not a guarantee. The text is checked and not stored.",
  units: COST.basic,
  input: {
    type: "object",
    properties: {
      text: { type: "string", description: "The message or link to check (up to 5,000 characters)." },
      lang: { type: "string", enum: ["en", "bn"], description: "Language of the reasons and advice. Default 'en'." },
    },
    required: ["text"],
    additionalProperties: false,
  },
  run: async (input) => {
    const message = text(input, "text", { required: true, max: 5000 })!;
    const lang = oneOf(input, "lang", LANGS, "en");
    const result = analyze(message);
    return {
      verdict: result.verdict,
      score: result.score,
      links: result.urls,
      reasons: result.findings.map((x) => ({ id: x.id, points: x.points, title: x.title[lang], detail: x.detail[lang], ...(x.url ? { link: x.url } : {}) })),
      advice: ADVICE[result.verdict][lang],
      note: lang === "bn" ? "এটা একটা সাহায্যকারী যাচাই, নিশ্চয়তা নয়।" : "A helper, not a guarantee.",
    };
  },
};

// ---------- Security ----------

const ERRORS: Record<ScanError["code"], [number, string]> = {
  "bad-url": [400, "That doesn't look like a website address. Try something like yourshop.com."],
  private: [400, "Only public websites can be checked, not private or internal addresses."],
  unreachable: [422, "The website couldn't be reached. Check the address and try again."],
  timeout: [504, "The website took too long to answer. Try again in a minute."],
};

// The same site checked again within a few minutes gets the saved answer (kinder to that site).
const scans = new Map<string, { result: ScanResult; until: number }>();

const securityScan: Operation = {
  tool: "check_website_security",
  title: "Website security check (Futels Security)",
  description:
    "Checks a public website's security from the outside (HTTPS and certificate, security headers, cookies, insecure content, email spoofing protection) and gives a score out of 100, a grade A to F, and what to fix. Takes a few seconds. Costs 20 units.",
  units: COST.securityScan,
  input: {
    type: "object",
    properties: {
      url: { type: "string", description: "The website, e.g. 'yourshop.com' or 'https://yourshop.com'." },
      lang: { type: "string", enum: ["en", "bn"], description: "Language of the findings. Default 'en'." },
    },
    required: ["url"],
    additionalProperties: false,
  },
  run: async (input) => {
    const url = text(input, "url", { required: true, max: 300 })!;
    const lang = oneOf(input, "lang", LANGS, "en");
    const cacheKey = url.toLowerCase().replace(/^https?:\/\//, "").replace(/\/+$/, "");
    let result: ScanResult;
    const saved = scans.get(cacheKey);
    if (saved && saved.until > Date.now()) {
      result = saved.result;
    } else {
      try {
        result = await scanWebsite(url);
      } catch (error) {
        if (error instanceof ScanError) {
          const [status, message] = ERRORS[error.code];
          throw apiError(status, error.code.replace("-", "_"), message);
        }
        throw error;
      }
      scans.set(cacheKey, { result, until: Date.now() + 5 * 60_000 });
      if (scans.size > 500) scans.delete(scans.keys().next().value as string);
    }
    const t = translator(lang);
    return {
      host: result.host,
      final_url: result.finalUrl,
      http_status: result.httpStatus,
      checked_at: result.scannedAt,
      score: result.score,
      grade: result.grade,
      checks: result.checks.map((c) => ({ id: c.id, group: c.group, status: c.status, ...checkText(c, t) })),
    };
  },
};

// ---------- Library ----------

async function library<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    throw apiError(502, "upstream_failed", error instanceof SourceError ? error.message : "The catalogue didn't answer. Please try again.");
  }
}

const query = { type: "string", description: "Search words, 1 to 120 characters." };
const page = { type: "integer", minimum: 1, maximum: 50, description: "Page of results (20 a page). Default 1." };

const libraryBooks: Operation = {
  tool: "search_books",
  title: "Search books",
  description: "Searches books (Open Library): title, authors, year, cover and whether it can be read free online. Can be limited to free-to-read or Bangla books.",
  units: COST.basic,
  input: {
    type: "object",
    properties: { q: query, page, free: { type: "boolean", description: "Only books free to read now." }, bangla: { type: "boolean", description: "Only Bangla books." } },
    required: ["q"],
    additionalProperties: false,
  },
  run: async (input) => {
    const q = text(input, "q", { required: true, max: 120 })!;
    return library(() => searchBooks(q, whole(input, "page", 1, 50, 1), flag(input, "free"), flag(input, "bangla")));
  },
};

const libraryBangla: Operation = {
  tool: "search_bangla_classics",
  title: "Search Bangla classics",
  description: "Searches Bangla literature on Bangla Wikisource (Rabindranath, Nazrul, Bankim and others): titles with a short snippet.",
  units: COST.basic,
  input: { type: "object", properties: { q: query, page }, required: ["q"], additionalProperties: false },
  run: async (input) => {
    const q = text(input, "q", { required: true, max: 120 })!;
    return library(() => searchBangla(q, whole(input, "page", 1, 50, 1)));
  },
};

const KINDS = ["all", "thesis", "article", "book", "report"] as const satisfies readonly PaperKind[];

const libraryPapers: Operation = {
  tool: "search_papers",
  title: "Search research and theses",
  description: "Searches research papers, theses, books and reports (OpenAlex), with links to free copies when there are any. Can be limited to work from Bangladesh.",
  units: COST.basic,
  input: {
    type: "object",
    properties: {
      q: query,
      page,
      kind: { type: "string", enum: KINDS, description: "Default 'all'." },
      bangladesh: { type: "boolean", description: "Only work by authors at Bangladeshi institutions." },
    },
    required: ["q"],
    additionalProperties: false,
  },
  run: async (input) => {
    const q = text(input, "q", { required: true, max: 120 })!;
    return library(() => searchPapers(q, whole(input, "page", 1, 50, 1), oneOf(input, "kind", KINDS, "all"), flag(input, "bangladesh")));
  },
};

// ---------- Agriculture ----------

const marketPrices: Operation = {
  tool: "get_market_prices",
  title: "Today's market prices (Futels Agriculture)",
  description: "Today's Dhaka retail and wholesale prices of rice, vegetables, fish, meat and other food from the Department of Agricultural Marketing (DAM), in taka, with the change since the previous report. Names are in Bangla as DAM writes them.",
  units: COST.basic,
  input: { type: "object", properties: {}, additionalProperties: false },
  run: async () => {
    const data = await getMarketPrices();
    if (!data) throw apiError(503, "upstream_failed", "Today's prices couldn't be loaded from DAM. Please try again later.");
    return data;
  },
};

export const OPERATIONS: Operation[] = [climateDistricts, climatePlaces, climateForecast, climateAir, shieldCheck, securityScan, libraryBooks, libraryBangla, libraryPapers, marketPrices];

export const operation = (tool: string) => OPERATIONS.find((op) => op.tool === tool);
