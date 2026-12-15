import "server-only";

// Today's market prices for Futels Agriculture's farmer app (the app's "আজকের বাজারদর" section).
//
// Source: the Department of Agricultural Marketing (কৃষি বিপণন অধিদপ্তর, DAM). Its home page, dam.gov.bd, shows
// Dhaka city's retail and wholesale prices for about 36 staples every day (rice, atta, lentils, oils, onion, potato,
// vegetables, fish, meat, eggs), each as a lowest-highest range in taka with the change from the day before, dated
// the day they were collected. DAM has no public API (its old price database, market.dam.gov.bd, has been down since
// 2023), so this reads that page and keeps only the two price lists. Every answer says where it came from and which
// day it is for, so the app never shows a number without its source and date.
//
// DAM is asked at most once per server instance every few hours (and Vercel's CDN keeps the answer in front of
// that); a page that can't be read gives an error, never old or guessed numbers.

export const SOURCE_URL = "https://dam.gov.bd/";
export const SOURCE_NAME = "কৃষি বিপণন অধিদপ্তর";

/** Fewer retail prices than this and the page counts as unreadable (it normally has 36). */
export const ENOUGH = 10;

export type MarketPrice = {
  /** As DAM writes it, e.g. "চাল স্বর্না-মোটা" or "সবজি - আলু". */
  name: string;
  /** "প্রতি কেজি", "১ লিটার", "প্রতিটি", ... ("" when DAM gives none). */
  unit: string;
  low: number;
  high: number;
  /** Percent change from DAM's previous report (0 when unchanged or not given). */
  change: number;
};

export type MarketPrices = {
  source: string;
  sourceUrl: string;
  area: string;
  /** The day DAM's prices are for, YYYY-MM-DD. */
  date: string;
  /** When Futels read DAM's page (ISO time). */
  fetchedAt: string;
  retail: MarketPrice[];
  wholesale: MarketPrice[];
};

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
const latinDigits = (s: string) => s.replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));
const toNumber = (s: string) => Number(latinDigits(s).replace(/,/g, ""));

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

/** The page as plain text: tags become spaces, entities and \u escapes (from embedded JSON) are decoded. */
export function pageText(html: string): string {
  return html
    .replace(/<(script|style)\b[^>]*>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, h: string) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, name: string) => ENTITIES[name.toLowerCase()] ?? m)
    .replace(/\s+/g, " ");
}

const NUM = "[0-9০-৯][0-9০-৯.,]*";
const HEADING = new RegExp(
  `ঢাকা মহানগরীর আজকের\\s*\\(\\s*(${NUM})-(${NUM})-(${NUM})\\s*\\)\\s*তারিখের বাজারদর\\s*\\(\\s*(খুচরা|পাইকারি)\\s*\\)\\s*:?`,
  "g",
);
// "name (unit) : low - high ▲ 4.35 %", items separated by "|" (DAM sometimes leaves the "|" out).
const ITEM = new RegExp(`([^:|]+?)\\s*:\\s*(${NUM})\\s*-\\s*(${NUM})\\s*(?:([≃▲▼])\\s*(-?\\s*${NUM})\\s*%)?`, "g");
// Where a list ends when nothing else stops it first.
const STOPS = ["নোটিশ বোর্ড", "নোটিশ", "খবর"];

/** One list ("name (unit) : low - high change %" repeated), as the page's text has it. */
export function parseList(text: string): MarketPrice[] {
  const prices: MarketPrice[] = [];
  const seen = new Set<string>();
  for (const m of text.matchAll(ITEM)) {
    let name = m[1].replace(/^[\s|,।]+/, "").trim();
    let unit = "";
    // The unit is the last bracket: "সবজি - আলু (প্রতি কেজি)", "সয়াবিন-খোলা(১ লিটার)".
    const u = name.match(/\(([^()]*)\)\s*$/);
    if (u && /কেজি|লিটার|টি|হালি|ডজন|গ্রাম/.test(u[1])) {
      unit = u[1].trim();
      name = name.slice(0, u.index).trim();
    }
    const a = toNumber(m[2]);
    const b = toNumber(m[3]);
    if (!name || name.length > 80 || !Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) continue;
    const key = `${name}|${unit}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const change = m[4] && m[4] !== "≃" && m[5] ? toNumber(m[5].replace(/\s/g, "")) : 0;
    prices.push({ name, unit, low: Math.min(a, b), high: Math.max(a, b), change: Number.isFinite(change) ? change : 0 });
  }
  return prices;
}

/** Reads DAM's home page. Null when its price lists aren't there or look wrong. */
export function parseDamHome(html: string, fetchedAt: Date = new Date()): MarketPrices | null {
  const text = pageText(html);
  const headings = [...text.matchAll(HEADING)];
  const lists: Partial<Record<"retail" | "wholesale", { date: string; prices: MarketPrice[] }>> = {};
  headings.forEach((h, i) => {
    const kind = h[4] === "খুচরা" ? "retail" : "wholesale";
    if (lists[kind]) return; // the first copy on the page is the one shown
    const start = (h.index ?? 0) + h[0].length;
    let end = Math.min(i + 1 < headings.length ? (headings[i + 1].index ?? text.length) : text.length, start + 8000);
    for (const stop of STOPS) {
      const at = text.indexOf(stop, start);
      if (at !== -1 && at < end) end = at;
    }
    const [d, mo, y] = [h[1], h[2], h[3]].map(toNumber);
    if (!(y >= 2020 && mo >= 1 && mo <= 12 && d >= 1 && d <= 31)) return;
    const date = `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    lists[kind] = { date, prices: parseList(text.slice(start, end)) };
  });
  const retail = lists.retail;
  if (!retail || retail.prices.length < ENOUGH) return null;
  const wholesale = lists.wholesale && lists.wholesale.date === retail.date ? lists.wholesale.prices : [];
  return {
    source: SOURCE_NAME,
    sourceUrl: SOURCE_URL,
    area: "ঢাকা মহানগরী",
    date: retail.date,
    fetchedAt: fetchedAt.toISOString(),
    retail: retail.prices,
    wholesale,
  };
}

const KEEP_MS = 3 * 60 * 60_000;
let kept: { at: number; data: MarketPrices } | null = null;
let running: Promise<MarketPrices | null> | null = null;

/** Why the last read failed, in a few words (no page content), for the route's 503 answer and the server log. */
export let lastProblem: string | null = null;

function why(e: unknown): string {
  if (!(e instanceof Error)) return String(e);
  const cause = (e as { cause?: { code?: string; message?: string } }).cause;
  return [e.name, cause?.code ?? cause?.message].filter(Boolean).join(": ").slice(0, 160);
}

async function fetchPage(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: { "User-Agent": "Futels Agriculture (+https://www.futels.com/futels-agriculture)", "Accept-Language": "bn" },
    signal: AbortSignal.timeout(12_000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`status ${res.status}`);
  return res.text();
}

async function loadDam(): Promise<MarketPrices | null> {
  let html: string;
  try {
    html = await fetchPage(SOURCE_URL);
  } catch (first) {
    // Some government servers send an incomplete certificate chain, which Node refuses though browsers accept it.
    // The same page over plain http is the fallback; the prices are public and nothing is sent.
    try {
      html = await fetchPage(SOURCE_URL.replace("https://", "http://"));
    } catch (second) {
      lastProblem = `fetch: https ${why(first)}; http ${why(second)}`;
      console.error("[krishi/market-prices]", lastProblem);
      return null;
    }
  }
  const data = parseDamHome(html);
  if (!data) {
    const text = pageText(html);
    lastProblem = `parse: ${html.length} bytes, ${[...text.matchAll(HEADING)].length} headings, বাজারদর ${text.includes("বাজারদর") ? "present" : "absent"}`;
    console.error("[krishi/market-prices]", lastProblem);
    return null;
  }
  lastProblem = null;
  return data;
}

/** The latest prices, or null when DAM's page can't be read right now. */
export async function getMarketPrices(): Promise<MarketPrices | null> {
  if (kept && Date.now() - kept.at < KEEP_MS) return kept.data;
  running ??= loadDam()
    .catch((e) => {
      lastProblem = `error: ${why(e)}`;
      console.error("[krishi/market-prices]", lastProblem);
      return null;
    })
    .then((data) => {
      if (data) kept = { at: Date.now(), data };
      return data;
    })
    .finally(() => {
      running = null;
    });
  return running;
}
