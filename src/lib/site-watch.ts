import type { Check, CheckStatus, ScanResult } from "./security-scan";
import type { SecurityPlan } from "./security-plans";

// Futels Security's monitoring: what a watched website looks like, and how two checks are compared. Pure, so it is
// tested (tests/site-watch.test.ts). The checking is in site-watch-run.ts, the database in site-watch-store.ts.

export type PlanId = SecurityPlan["id"];
export type Statuses = Record<string, CheckStatus>;

/** What one look at a site found. "blocked" = it answered, but refused our checker, so there is nothing to compare. */
export type Look =
  | { kind: "ok"; result: ScanResult }
  | { kind: "down"; reason: "unreachable" | "timeout" | "error"; httpStatus?: number }
  | { kind: "blocked"; httpStatus: number };

export type WatchedSite = {
  id: string;
  host: string;
  email: string;
  lang: "en" | "bn";
  plan: PlanId;
  active: boolean;
  createdAt: Date;
  nextCheckAt: Date;
  /** The last statuses the customer knows about: the next check is compared with these. */
  statuses?: Statuses;
  /** The strongest certificate warning already emailed (see certLevel). */
  certLevel?: number;
  /** Set while the site doesn't open and the customer has been told. */
  downSince?: Date;
  last?: { at: Date; outcome: Look["kind"]; httpStatus?: number; score?: number; grade?: ScanResult["grade"]; toFix?: string[]; emailed?: "sent" | "failed" };
  history?: { at: Date; outcome: Look["kind"]; score?: number }[];
};

/** Days between checks: the plans' promises (security-plans.ts). */
export const CHECK_EVERY: Record<PlanId, number> = { watch: 7, guard: 1 };

/** The morning (8 am in Bangladesh, just before the daily job in vercel.json) from which a site is due again. */
export function nextCheck(now: Date, days: number): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + days, 2));
}

const SEVERITY: Record<CheckStatus, number> = { pass: 0, info: 0, warn: 1, fail: 2 };

/** One status per check; a check reported twice (insecure scripts and insecure pictures) counts as its worst. */
export function statusesOf(checks: Check[]): Statuses {
  const statuses: Statuses = {};
  for (const { id, status } of checks) {
    if (!(id in statuses) || SEVERITY[status] > SEVERITY[statuses[id]]) statuses[id] = status;
  }
  return statuses;
}

/** Checks that got worse since `before`. A check that wasn't there before is new, not worse. */
export function gotWorse(before: Statuses, checks: Check[], plan: PlanId): Check[] {
  const now = statusesOf(checks);
  return checks.filter((check) => {
    const old = before[check.id];
    if (!old || check.status !== now[check.id]) return false;
    if (check.id === "certificate") return false; // has its own reminders: certLevel
    if (check.group === "email" && plan !== "guard") return false; // only Guard watches email records
    if (check.id === "dmarc" && old === "pass" && check.status === "info") return true; // from blocking fakes to only watching
    return SEVERITY[check.status] > SEVERITY[old];
  });
}

/** 0 fine, 1 expires within 14 days, 2 within 3 days, 3 expired or not trusted. null = the certificate couldn't be seen. */
export function certLevel(checks: Check[]): number | null {
  const cert = checks.find((check) => check.id === "certificate");
  if (!cert) return null;
  if (cert.status === "fail") return 3;
  if (cert.status !== "warn") return 0;
  return Number(cert.vars?.days) <= 3 ? 2 : 1;
}

/** What to tell the customer. Nothing in it = no email. */
export type Alert = {
  down?: Extract<Look, { kind: "down" }>;
  /** Opens again after we said it didn't. */
  backUp?: boolean;
  certificate?: Check;
  worse: Check[];
};
export const isWorthSending = (alert: Alert) => Boolean(alert.down || alert.backUp || alert.certificate || alert.worse.length);

/** What a look means for this site. The first check only sets the starting point, so it never alerts. */
export function alertFor(site: Pick<WatchedSite, "statuses" | "certLevel" | "downSince" | "plan">, look: Look): Alert {
  if (look.kind === "blocked") return { worse: [] };
  if (look.kind === "down") return site.downSince || !site.statuses ? { worse: [] } : { down: look, worse: [] };
  if (!site.statuses) return { worse: [] };
  const { checks } = look.result;
  const level = certLevel(checks);
  return {
    ...(site.downSince ? { backUp: true } : {}),
    ...(level !== null && level > (site.certLevel ?? 0) ? { certificate: checks.find((check) => check.id === "certificate") } : {}),
    worse: gotWorse(site.statuses, checks, site.plan),
  };
}

/** Only what both looks agree on, so a hiccup (a slow DNS answer, a restart) never sends an alarm. */
export function confirmed(first: Alert, second: Alert): Alert {
  return {
    ...(first.down && second.down ? { down: second.down } : {}),
    ...(second.backUp ? { backUp: true } : {}),
    ...(first.certificate && second.certificate ? { certificate: second.certificate } : {}),
    worse: second.worse.filter((check) => first.worse.some((c) => c.id === check.id)),
  };
}

/** Anything alarming, or a site we couldn't read, is looked at again before anyone is told. */
export const needsSecondLook = (look: Look, alert: Alert) => look.kind !== "ok" || Boolean(alert.certificate || alert.worse.length);
