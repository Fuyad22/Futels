"use server";

import { translator } from "@/lib/i18n";
import { isRateLimited } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-ip";
import { CAPTCHA_FAILED, verifyTurnstile } from "@/lib/turnstile";
import { runSpeedCheck, SpeedError, type SpeedResult, type Strategy } from "@/lib/speed-check";

export type SpeedCheckState =
  | { status: "idle" }
  | { status: "error"; message: string; url: string; strategy: Strategy; at: number }
  | ({ status: "done"; input: string; at: number } & SpeedResult);

// The same page checked again within a few minutes gets the saved answer: Google's test takes
// up to a minute and has a daily limit, and a page's speed doesn't change that fast.
const cache = new Map<string, { result: SpeedResult; expires: number }>();
const CACHE_MS = 10 * 60_000;

const ERRORS: Record<SpeedError["code"], string> = {
  "bad-url": "That doesn’t look like a website address. Try something like yourshop.com.",
  private: "We can only check public websites, not private or internal addresses.",
  unreachable: "Google couldn’t open that page. Check the address and try again.",
  timeout: "The test took too long. Some sites are very slow to load; try again in a minute.",
  busy: "Google’s speed test is busy right now. Please try again in a few minutes.",
};

export async function speedCheckAction(_previous: SpeedCheckState, formData: FormData): Promise<SpeedCheckState> {
  const t = translator(formData.get("lang") === "bn" ? "bn" : "en");
  const url = String(formData.get("url") ?? "").slice(0, 300);
  const strategy: Strategy = formData.get("strategy") === "desktop" ? "desktop" : "mobile";
  const fail = (message: string): SpeedCheckState => ({ status: "error", message: t(message), url, strategy, at: Date.now() });

  if (formData.get("website")) return fail(ERRORS["bad-url"]); // bot trap
  const ip = await getClientIp();
  if (isRateLimited(`speed-check:${ip}`, 4, 60_000) || isRateLimited(`speed-check-hour:${ip}`, 20, 3_600_000)) {
    return fail("Too many checks. Please wait a minute and try again.");
  }
  if (!(await verifyTurnstile(formData, ip))) return fail(CAPTCHA_FAILED);

  const key = `${strategy}:${url.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  try {
    const saved = cache.get(key);
    let result: SpeedResult;
    if (saved && saved.expires > Date.now()) {
      result = saved.result;
    } else {
      result = await runSpeedCheck(url, strategy);
      cache.set(key, { result, expires: Date.now() + CACHE_MS });
      if (cache.size > 300) cache.delete(cache.keys().next().value as string);
    }
    return { status: "done", input: url, at: Date.now(), ...result };
  } catch (error) {
    if (error instanceof SpeedError) return fail(ERRORS[error.code]);
    console.error("Speed check failed", error);
    return fail(ERRORS.unreachable);
  }
}
