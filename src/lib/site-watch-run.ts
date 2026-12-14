import "server-only";
import { sendEmail } from "./email";
import { ScanError, scanWebsite, type ScanResult } from "./security-scan";
import { CHECK_EVERY, alertFor, certLevel, confirmed, isWorthSending, needsSecondLook, nextCheck, statusesOf, type Alert, type Look, type WatchedSite } from "./site-watch";
import { siteWatchEmail } from "./site-watch-email";
import { saveCheck, type CheckOutcome } from "./site-watch-store";

// Checks one watched website and emails its owner if something got worse, its certificate is about to expire, or it
// doesn't open. Anything alarming is looked at a second time first. It uses the same outside-only scan as the free
// check (security-scan.ts).

/** One site can't hold up the rest: two looks and the pause between them stay under ~35 seconds. */
const LOOK_MS = 15_000;
const PAUSE_MS = 3_000;

export async function lookAt(host: string): Promise<Look> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let result: ScanResult;
  try {
    const scan = scanWebsite(host);
    scan.catch(() => {}); // it may still fail after we stopped waiting
    result = await Promise.race([scan, new Promise<never>((_, reject) => (timer = setTimeout(() => reject(new ScanError("timeout")), LOOK_MS)))]);
  } catch (error) {
    if (!(error instanceof ScanError)) throw error;
    return { kind: "down", reason: error.code === "timeout" ? "timeout" : "unreachable" };
  } finally {
    clearTimeout(timer);
  }
  const { httpStatus } = result;
  if (httpStatus < 400) return { kind: "ok", result };
  // "Not for you" answers are usually a firewall refusing robots: people may well see the site.
  return [401, 403, 429].includes(httpStatus) ? { kind: "blocked", httpStatus } : { kind: "down", reason: "error", httpStatus };
}

/** `site` must be claimed first (site-watch-store.ts). Returns what was found and whether an email went out. */
export async function checkSite(site: WatchedSite, pauseMs = PAUSE_MS): Promise<CheckOutcome["last"]> {
  let look = await lookAt(site.host);
  const first = alertFor(site, look);
  let alert: Alert = first;
  let unsure = false;
  if (needsSecondLook(look, first)) {
    await new Promise((resolve) => setTimeout(resolve, pauseMs));
    look = await lookAt(site.host);
    const second = alertFor(site, look);
    alert = confirmed(first, second);
    // Seen only once: don't alarm anyone, but look again tomorrow.
    unsure = Boolean(second.down && !alert.down) || Boolean(second.certificate && !alert.certificate) || second.worse.length > alert.worse.length;
  }

  const now = new Date();
  let emailed: "sent" | "failed" | undefined;
  if (isWorthSending(alert)) {
    const replyTo = process.env.NOTIFY_EMAIL;
    const ok = await sendEmail({ to: site.email, ...siteWatchEmail(site.host, site.lang, alert, now), ...(replyTo ? { replyTo } : {}) });
    emailed = ok ? "sent" : "failed";
  }

  const outcome: CheckOutcome = {
    last: { at: now, outcome: look.kind, ...(emailed ? { emailed } : {}) },
    nextCheckAt: now,
    downSince: site.downSince,
  };
  let soon = unsure || emailed === "failed" || look.kind !== "ok";
  if (look.kind === "ok") {
    const { checks, score, grade } = look.result;
    Object.assign(outcome.last, { score, grade, toFix: [...new Set(checks.filter((c) => c.status === "fail" || c.status === "warn").map((c) => c.id))] });
    const level = certLevel(checks);
    if (level) soon = true; // follow an ending certificate day by day, on every plan
    if (!site.statuses) {
      // The starting point. A certificate problem isn't marked as told, so the next check emails about it.
      outcome.statuses = statusesOf(checks);
    } else if (emailed !== "failed") {
      // The new normal, except what was seen only once. Checks missing this time (a site without HTTPS has fewer) are kept.
      const fresh = statusesOf(checks);
      for (const check of alertFor(site, look).worse) {
        if (!alert.worse.some((c) => c.id === check.id)) delete fresh[check.id];
      }
      outcome.statuses = { ...site.statuses, ...fresh };
      if (level !== null && (level < (site.certLevel ?? 0) || alert.certificate)) outcome.certLevel = level;
      outcome.downSince = undefined;
    }
  } else if ("httpStatus" in look && look.httpStatus) outcome.last.httpStatus = look.httpStatus;
  if (alert.down && emailed === "sent") outcome.downSince = now;
  outcome.nextCheckAt = nextCheck(now, soon ? 1 : CHECK_EVERY[site.plan]);

  await saveCheck(site.id, outcome);
  return outcome.last;
}
