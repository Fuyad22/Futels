import { describe, expect, it } from "vitest";
import { checkText, type Check, type ScanResult } from "@/lib/security-scan";
import { alertFor, certLevel, confirmed, gotWorse, isWorthSending, nextCheck, statusesOf, type Look } from "@/lib/site-watch";
import { siteWatchEmail } from "@/lib/site-watch-email";
import vercel from "../vercel.json";

const check = (id: string, status: Check["status"], group: Check["group"] = "headers", vars?: Check["vars"]): Check => ({ id, status, group, title: `${id} title`, detail: "detail", vars });
const cert = (status: Check["status"], days: number): Check => ({
  id: "certificate", group: "connection", status, title: "The certificate expires in {days} days", detail: "When it expires, browsers block the site with a security warning.", fix: "Renew it now, and turn on automatic renewal.", vars: { days },
});
const ok = (...checks: Check[]): Look => ({ kind: "ok", result: { checks } as ScanResult });

describe("website watch: comparing two checks", () => {
  it("finds only what got worse", () => {
    const before = statusesOf([check("csp", "pass"), check("hsts", "warn"), check("cookies", "info"), check("tls", "warn")]);
    const worse = gotWorse(before, [check("csp", "warn"), check("hsts", "pass"), check("cookies", "warn"), check("tls", "fail"), check("new-check", "fail")], "watch");
    expect(worse.map((c) => c.id)).toEqual(["csp", "cookies", "tls"]);
    expect(gotWorse(before, [check("csp", "info"), check("hsts", "warn")], "watch")).toEqual([]);
  });

  it("tells only Guard customers about email records, as the plans say", () => {
    const before = { spf: "pass", dmarc: "pass" } as const;
    const now = [check("spf", "warn", "email"), check("dmarc", "info", "email")];
    expect(gotWorse(before, now, "watch")).toEqual([]);
    expect(gotWorse(before, now, "guard").map((c) => c.id)).toEqual(["spf", "dmarc"]);
  });

  it("counts a check reported twice as its worst", () => {
    const twice = [check("mixed", "fail", "content"), check("mixed", "warn", "content")];
    expect(statusesOf(twice)).toEqual({ mixed: "fail" });
    expect(gotWorse({ mixed: "pass" }, twice, "watch")).toHaveLength(1);
  });

  it("reminds about a certificate at 14 days, 3 days and when it fails, once each", () => {
    expect([cert("pass", 60), cert("warn", 13), cert("warn", 3), cert("fail", 0)].map((c) => certLevel([c]))).toEqual([0, 1, 2, 3]);
    expect(certLevel([])).toBeNull();
    const site = { statuses: {}, plan: "watch" as const };
    expect(alertFor(site, ok(cert("warn", 13))).certificate).toBeDefined();
    expect(alertFor({ ...site, certLevel: 1 }, ok(cert("warn", 12))).certificate).toBeUndefined();
    expect(alertFor({ ...site, certLevel: 1 }, ok(cert("warn", 2))).certificate).toBeDefined();
  });

  it("says once that a site is down, and once that it is back", () => {
    const down: Look = { kind: "down", reason: "unreachable" };
    const site = { statuses: { csp: "pass" as const }, plan: "watch" as const };
    expect(alertFor(site, down).down).toBeDefined();
    expect(isWorthSending(alertFor({ ...site, downSince: new Date() }, down))).toBe(false);
    expect(alertFor({ ...site, downSince: new Date() }, ok(check("csp", "pass"))).backUp).toBe(true);
    expect(isWorthSending(alertFor({ plan: "watch" }, down))).toBe(false);
    expect(isWorthSending(alertFor(site, { kind: "blocked", httpStatus: 403 }))).toBe(false);
  });

  it("drops anything the second look doesn't confirm", () => {
    const first = { worse: [check("csp", "warn"), check("spf", "warn", "email")] };
    expect(confirmed(first, { worse: [check("csp", "warn"), check("hsts", "warn")] }).worse.map((c) => c.id)).toEqual(["csp"]);
    expect(isWorthSending(confirmed({ down: { kind: "down", reason: "timeout" }, worse: [] }, { worse: [] }))).toBe(false);
  });

  it("has every site due before the daily job, on the right day", () => {
    const job = vercel.crons.find((c) => c.path === "/api/cron/site-watch")!.schedule;
    expect(job).toBe("30 2 * * *");
    // Added in the afternoon: checked the next morning. Checked by a late job: still due the next morning.
    expect(nextCheck(new Date("2026-12-14T09:00:00Z"), 1).toISOString()).toBe("2026-12-15T02:00:00.000Z");
    expect(nextCheck(new Date("2026-12-14T03:29:00Z"), 1).toISOString()).toBe("2026-12-15T02:00:00.000Z");
    expect(nextCheck(new Date("2026-12-31T02:31:00Z"), 7).toISOString()).toBe("2027-01-07T02:00:00.000Z");
  });
});

describe("website watch: the email", () => {
  const at = new Date("2026-12-14T02:31:00Z");
  it("is written in the customer's language, with the numbers filled in", () => {
    const en = siteWatchEmail("yourshop.com", "en", { certificate: cert("warn", 6), worse: [] }, at);
    expect(en.subject).toBe("yourshop.com: the security certificate expires soon");
    expect(en.text).toContain("expires in 6 days");
    expect(en.text).toContain("14 Dec 2026, 8:31 am");
    const bn = siteWatchEmail("yourshop.com", "bn", { certificate: cert("warn", 6), worse: [] }, at);
    expect(bn.text).not.toContain("expires");
    expect(bn.html).toContain("https://www.futels.com/futels-security?url=yourshop.com");
    expect(bn.text).toContain("১৪ ডিসেম্বর ২০২৬, সকাল ৮:৩১ মিনিটে");
    expect(bn.text).toContain("৬ দিন");
  });

  it("escapes what the website itself supplied", () => {
    const bad: Check = { id: "cookies", group: "cookies", status: "warn", title: "{names}", detail: "x", vars: { names: "<img src=x>" } };
    expect(siteWatchEmail("a.com", "en", { worse: [bad] }, at).html).not.toContain("<img");
    expect(checkText(bad, (s) => s).title).toBe("<img src=x>");
  });
});
