"use server";

import { translator } from "@/lib/i18n";
import { isRateLimited } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-ip";
import { CAPTCHA_FAILED, verifyTurnstile } from "@/lib/turnstile";
import { ScanError, scanWebsite, type CheckGroup, type CheckStatus, type ScanResult } from "@/lib/security-scan";

export type ShownCheck = { id: string; group: CheckGroup; status: CheckStatus; title: string; detail: string; fix?: string };
export type SecurityCheckState =
  | { status: "idle" }
  | { status: "error"; message: string; url: string; at: number }
  | { status: "done"; url: string; host: string; finalUrl: string; scannedAt: string; score: number; grade: ScanResult["grade"]; checks: ShownCheck[]; at: number };

// The same site checked again within a few minutes gets the saved answer (kinder to that site).
const cache = new Map<string, { result: ScanResult; expires: number }>();
const CACHE_MS = 5 * 60_000;

const ERRORS: Record<ScanError["code"], string> = {
  "bad-url": "That doesn’t look like a website address. Try something like yourshop.com.",
  private: "We can only check public websites, not private or internal addresses.",
  unreachable: "We couldn’t reach that website. Check the address and try again.",
  timeout: "The website took too long to answer. Try again in a minute.",
};

export async function securityCheckAction(_previous: SecurityCheckState, formData: FormData): Promise<SecurityCheckState> {
  const lang = formData.get("lang") === "bn" ? "bn" : "en";
  const t = translator(lang);
  const url = String(formData.get("url") ?? "").slice(0, 300);
  const fail = (message: string): SecurityCheckState => ({ status: "error", message: t(message), url, at: Date.now() });

  if (formData.get("website")) return fail(ERRORS["bad-url"]); // bot trap
  const ip = await getClientIp();
  if (isRateLimited(`security-check:${ip}`, 6, 60_000) || isRateLimited(`security-check-hour:${ip}`, 40, 3_600_000)) {
    return fail("Too many checks. Please wait a minute and try again.");
  }
  if (!(await verifyTurnstile(formData, ip))) return fail(CAPTCHA_FAILED);

  let result: ScanResult;
  try {
    const key = url.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/+$/, "");
    const saved = cache.get(key);
    if (saved && saved.expires > Date.now()) {
      result = saved.result;
    } else {
      result = await scanWebsite(url);
      cache.set(key, { result, expires: Date.now() + CACHE_MS });
      if (cache.size > 500) cache.delete(cache.keys().next().value as string);
    }
  } catch (error) {
    if (error instanceof ScanError) return fail(ERRORS[error.code]);
    console.error("Security check failed", error);
    return fail(ERRORS.unreachable);
  }

  // Translate, then fill in the {placeholders}.
  const fill = (text: string, vars?: Record<string, string | number>) =>
    t(text).replace(/\{(\w+)\}/g, (_, key: string) => String(vars?.[key] ?? `{${key}}`));
  const checks = result.checks.map((c) => ({
    id: c.id,
    group: c.group,
    status: c.status,
    title: fill(c.title, c.vars),
    detail: fill(c.detail, c.vars),
    ...(c.fix ? { fix: fill(c.fix, c.vars) } : {}),
  }));
  return { status: "done", url, host: result.host, finalUrl: result.finalUrl, scannedAt: result.scannedAt, score: result.score, grade: result.grade, checks, at: Date.now() };
}
