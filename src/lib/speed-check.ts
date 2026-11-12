import "server-only";
import { normaliseTarget, ScanError } from "@/lib/security-scan";

// Website speed check for /futels-web, run by Google PageSpeed Insights (Lighthouse): Google
// loads the page like a phone (or a computer) would and times it. We only send Google the
// address, after the same checks as the security scan (public names, ports 80/443). Google's
// English audit text is replaced by our own plain words, so only audits we know are shown.
// PAGESPEED_API_KEY (optional, free from Google Cloud) raises Google's daily limit.

const ENDPOINT = process.env.PAGESPEED_ENDPOINT ?? "https://www.googleapis.com/pagespeedonline/v5/runPagespeed";
const TIMEOUT_MS = 55_000;

export type Strategy = "mobile" | "desktop";
export type MetricId = "lcp" | "fcp" | "tbt" | "cls" | "si";
export type Rating = "good" | "ok" | "poor";

export type SpeedMetric = { id: MetricId; value: number; rating: Rating }; // ms, or a plain number for CLS
export type SpeedTip = { id: string; savingsMs: number };
export type SpeedResult = {
  url: string;
  host: string;
  strategy: Strategy;
  score: number; // 0-100
  metrics: SpeedMetric[];
  tips: SpeedTip[];
  /** What real Chrome visitors saw over the last 28 days, when Google has enough of them. */
  field?: { lcpMs: number; rating: Rating };
  checkedAt: string;
};

export class SpeedError extends Error {
  constructor(public code: "bad-url" | "private" | "unreachable" | "timeout" | "busy") {
    super(code);
  }
}

// Google's thresholds for "good" and "needs work" (above the second is poor).
const LIMITS: Record<MetricId, [number, number]> = {
  lcp: [2500, 4000],
  fcp: [1800, 3000],
  tbt: [200, 600],
  cls: [0.1, 0.25],
  si: [3400, 5800],
};
const AUDITS: Record<MetricId, string> = {
  lcp: "largest-contentful-paint",
  fcp: "first-contentful-paint",
  tbt: "total-blocking-time",
  cls: "cumulative-layout-shift",
  si: "speed-index",
};
/** Speed tips we explain in our own words (see components/speed-check.tsx); others are skipped. */
export const KNOWN_TIPS = [
  "render-blocking-resources",
  "uses-optimized-images",
  "modern-image-formats",
  "uses-responsive-images",
  "offscreen-images",
  "unused-javascript",
  "unused-css-rules",
  "unminified-javascript",
  "unminified-css",
  "server-response-time",
  "uses-text-compression",
  "redirects",
  "efficient-animated-content",
  "uses-long-cache-ttl",
  "total-byte-weight",
  "dom-size",
  "font-display",
  "third-party-summary",
] as const;

export const rate = (id: MetricId, value: number): Rating =>
  value <= LIMITS[id][0] ? "good" : value <= LIMITS[id][1] ? "ok" : "poor";

type Audit = { score?: number | null; numericValue?: number; details?: { type?: string; overallSavingsMs?: number } };
type PsiResponse = {
  id?: string;
  lighthouseResult?: {
    finalUrl?: string;
    finalDisplayedUrl?: string;
    runtimeError?: { code?: string };
    categories?: { performance?: { score?: number | null } };
    audits?: Record<string, Audit>;
  };
  loadingExperience?: { metrics?: { LARGEST_CONTENTFUL_PAINT_MS?: { percentile?: number } }; origin_fallback?: boolean };
  error?: { code?: number; message?: string };
};

export async function runSpeedCheck(input: string, strategy: Strategy): Promise<SpeedResult> {
  let target: URL;
  try {
    target = normaliseTarget(input);
  } catch (error) {
    if (error instanceof ScanError && (error.code === "bad-url" || error.code === "private")) throw new SpeedError(error.code);
    throw new SpeedError("bad-url");
  }

  const query = new URLSearchParams({ url: target.toString(), strategy, category: "performance", locale: "en" });
  if (process.env.PAGESPEED_API_KEY) query.set("key", process.env.PAGESPEED_API_KEY);

  let response: Response;
  try {
    response = await fetch(`${ENDPOINT}?${query}`, { signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store" });
  } catch (error) {
    throw new SpeedError(error instanceof Error && error.name === "TimeoutError" ? "timeout" : "unreachable");
  }
  if (response.status === 429) throw new SpeedError("busy");
  const data = (await response.json().catch(() => ({}))) as PsiResponse;
  if (!response.ok || !data.lighthouseResult) {
    // 400 with FAILED_DOCUMENT_REQUEST, DNS_FAILURE, ...: Google couldn't load the page.
    if (response.status >= 500 && !/document|dns|load/i.test(data.error?.message ?? "")) throw new SpeedError("busy");
    throw new SpeedError("unreachable");
  }

  const lh = data.lighthouseResult;
  if (lh.runtimeError?.code && lh.runtimeError.code !== "NO_ERROR") throw new SpeedError("unreachable");
  const audits = lh.audits ?? {};
  const scoreValue = lh.categories?.performance?.score;
  if (typeof scoreValue !== "number") throw new SpeedError("unreachable");

  const metrics: SpeedMetric[] = (Object.keys(AUDITS) as MetricId[]).flatMap((id) => {
    const value = audits[AUDITS[id]]?.numericValue;
    return typeof value === "number" && Number.isFinite(value) ? [{ id, value, rating: rate(id, value) }] : [];
  });

  const tips: SpeedTip[] = KNOWN_TIPS.flatMap((id) => {
    const audit = audits[id];
    if (!audit || audit.score === null || audit.score === undefined || audit.score >= 0.9) return [];
    return [{ id, savingsMs: Math.max(0, Math.round(audit.details?.overallSavingsMs ?? 0)) }];
  })
    .sort((a, b) => b.savingsMs - a.savingsMs)
    .slice(0, 5);

  const lcpField = data.loadingExperience?.metrics?.LARGEST_CONTENTFUL_PAINT_MS?.percentile;
  const finalUrl = lh.finalDisplayedUrl ?? lh.finalUrl ?? target.toString();
  let host = target.hostname;
  try {
    host = new URL(finalUrl).hostname;
  } catch {}

  return {
    url: finalUrl,
    host,
    strategy,
    score: Math.round(scoreValue * 100),
    metrics,
    tips,
    ...(typeof lcpField === "number" && !data.loadingExperience?.origin_fallback ? { field: { lcpMs: lcpField, rating: rate("lcp", lcpField) } } : {}),
    checkedAt: new Date().toISOString(),
  };
}
