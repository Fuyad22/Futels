import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Check, ScanResult } from "@/lib/security-scan";

// Website watch against a real MongoDB, with the scan, the email service and the login check replaced. Runs only when
// TEST_MONGODB_URI points at a throwaway database (see news-admin-db.test.ts). Never a real one: it deletes what it finds.
const uri = process.env.TEST_MONGODB_URI;

type Sent = { data: { id: string } | null; error: { message: string } | null };
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- typed so the tests can read what was sent
const send = vi.fn(async (message: { to: string; subject: string; replyTo?: string }): Promise<Sent> => ({ data: { id: "1" }, error: null }));
vi.mock("resend", () => ({ Resend: class { emails = { send }; } }));
let admin: object | null = { id: "u" };
vi.mock("@/lib/admin", () => ({
  signedInAdmin: async () => admin,
  assertAdmin: async () => { if (!admin) throw new Error("Not allowed."); return admin; },
}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

type Answer = Partial<Record<string, Check["status"]>> | number | "unreachable";
let answers: Answer[] = [];
const GROUP: Record<string, Check["group"]> = { spf: "email", certificate: "connection" };
vi.mock("@/lib/security-scan", async (original) => {
  const real = await original<typeof import("@/lib/security-scan")>();
  return {
    ...real,
    scanWebsite: async (host: string): Promise<ScanResult> => {
      // The last answer repeats.
      const answer = answers.length > 1 ? answers.shift()! : answers[0];
      if (answer === "unreachable") throw new real.ScanError("unreachable");
      const statuses = typeof answer === "number" ? {} : answer;
      const checks = Object.entries(statuses).map(([id, status]): Check => ({ id, status: status!, group: GROUP[id] ?? "headers", title: `${id} {days}`, detail: "d", vars: { days: 9 } }));
      return { host, finalUrl: `https://${host}/`, httpStatus: typeof answer === "number" ? answer : 200, scannedAt: "", score: 90, grade: "A", checks };
    },
  };
});

describe.skipIf(!uri)("website watch with a database", async () => {
  process.env.MONGODB_URI = uri;
  process.env.MONGODB_DB = "futels_watch_test";
  process.env.RESEND_API_KEY = "re_test";
  process.env.EMAIL_FROM = "Futels <alerts@example.com>";
  process.env.NOTIFY_EMAIL = "owner@example.com";
  process.env.CRON_SECRET = "s3cret";
  const { getDb } = await import("@/lib/mongodb");
  const store = await import("@/lib/site-watch-store");
  const { checkSite } = await import("@/lib/site-watch-run");
  const actions = await import("@/lib/site-watch-actions");
  const cron = await import("@/app/api/cron/site-watch/route");

  beforeAll(async () => { await (await getDb()).dropDatabase(); });
  afterAll(async () => { await (await getDb()).dropDatabase(); });
  beforeEach(async () => {
    await (await getDb()).collection("watched_sites").deleteMany({});
    send.mockClear();
    admin = { id: "u" };
  });

  const good = { csp: "pass", hsts: "pass", spf: "pass", certificate: "pass" } as const;
  const form = (values: Record<string, string> = {}) => {
    const data = new FormData();
    for (const [k, v] of Object.entries({ host: "https://YourShop.com/page", email: "Owner@Shop.com", plan: "watch", lang: "en", permission: "yes", ...values })) data.set(k, v);
    return data;
  };
  const add = async (values?: Record<string, string>) => {
    answers = [good];
    const result = await actions.addSiteAction({ status: "idle" }, form(values));
    expect(result.status).toBe("added");
    return (await store.allWatchedSites())[0];
  };
  const recheck = async (id: string, ...next: Answer[]) => {
    answers = next;
    await checkSite((await store.claimSite(id, new Date()))!, 0);
    return (await store.allWatchedSites()).find((s) => s.id === id)!;
  };
  const days = (site: { nextCheckAt: Date }) => Math.round((site.nextCheckAt.getTime() - Date.now()) / 86_400_000);

  it("adds a site, checks it once and emails nobody", async () => {
    const site = await add();
    expect(site).toMatchObject({ host: "yourshop.com", email: "owner@shop.com", statuses: good, last: { outcome: "ok", grade: "A" } });
    expect(days(site)).toBeGreaterThanOrEqual(6);
    expect(send).not.toHaveBeenCalled();
  });

  it("refuses bad input, duplicates, too many sites for the plan, and people who aren't admins", async () => {
    await add();
    const tries: [Record<string, string>, RegExp][] = [
      [{ host: "127.0.0.1" }, /public website/], [{ host: "localhost" }, /public website/], [{ email: "nope" }, /email/], [{ plan: "x" }, /plan/],
      [{ permission: "" }, /permission/], [{ host: "other.com" }, /covers 1 website,/], [{ plan: "guard" }, /already has that website/],
    ];
    for (const [values, message] of tries) {
      const result = await actions.addSiteAction({ status: "idle" }, form(values));
      expect(result.status === "error" && result.message).toMatch(message);
    }
    admin = null;
    expect((await actions.addSiteAction({ status: "idle" }, form({ email: "b@shop.com" }))).status).toBe("error");
    const [site] = await store.allWatchedSites();
    await expect(actions.removeSiteAction(form({ id: site.id }))).rejects.toThrow();
    expect(await store.allWatchedSites()).toHaveLength(1);
  });

  it("emails once when something gets worse, and again only after it was fixed", async () => {
    const { id } = await add();
    await recheck(id, { ...good, csp: "warn" });
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][0]).toMatchObject({ to: "owner@shop.com", replyTo: "owner@example.com", subject: "yourshop.com: 1 thing needs attention" });
    await recheck(id, { ...good, csp: "warn" });
    expect(send).toHaveBeenCalledTimes(1);
    await recheck(id, good);
    await recheck(id, { ...good, csp: "warn" });
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("stays quiet about a hiccup but looks again the next day", async () => {
    const { id } = await add();
    await recheck(id, { ...good, csp: "warn" }, good);
    expect(send).not.toHaveBeenCalled();
    const site = await recheck(id, good, good);
    expect(site.statuses?.csp).toBe("pass");
    // Worse only in the second look: not told, not forgotten.
    const unsure = await recheck(id, "unreachable", { ...good, csp: "warn" });
    expect(send).not.toHaveBeenCalled();
    expect(unsure.statuses?.csp).toBe("pass");
    expect(days(unsure)).toBeLessThanOrEqual(1);
    await recheck(id, { ...good, csp: "warn" });
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("tries again when the email couldn't be sent", async () => {
    const { id } = await add();
    send.mockResolvedValueOnce({ data: null, error: { message: "down" } });
    const failed = await recheck(id, { ...good, csp: "warn" });
    expect(failed.last?.emailed).toBe("failed");
    expect(days(failed)).toBeLessThanOrEqual(1);
    expect((await recheck(id, { ...good, csp: "warn" })).last?.emailed).toBe("sent");
    send.mockResolvedValueOnce({ data: null, error: { message: "down" } });
    expect((await recheck(id, "unreachable")).downSince).toBeUndefined();
    expect((await recheck(id, "unreachable")).downSince).toBeInstanceOf(Date);
  });

  it("says once that the site is down (or shows an error), and once that it's back", async () => {
    const { id } = await add();
    await recheck(id, 500);
    await recheck(id, 500);
    await recheck(id, "unreachable");
    expect(send.mock.calls.map(([m]) => m.subject)).toEqual(["yourshop.com isn’t opening"]);
    const back = await recheck(id, good);
    expect(send.mock.calls.at(-1)![0].subject).toBe("yourshop.com opens again");
    expect(back.downSince).toBeUndefined();
    await recheck(id, 403);
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("follows an ending certificate daily, and warns once per stage", async () => {
    const { id } = await add();
    const site = await recheck(id, { ...good, certificate: "warn" });
    expect(site.certLevel).toBe(1);
    expect(days(site)).toBeLessThanOrEqual(1);
    await recheck(id, { ...good, certificate: "warn" });
    expect(send).toHaveBeenCalledTimes(1);
    await recheck(id, { ...good, certificate: "fail" });
    expect(send).toHaveBeenCalledTimes(2);
    expect((await recheck(id, good)).certLevel).toBe(0);
  });

  it("runs the daily job: only with the secret, only for due and active sites, never twice at once", async () => {
    const first = await add();
    await add({ host: "two.com", email: "two@shop.com" });
    const all = (await getDb()).collection("watched_sites");
    const run = (secret = "s3cret") => cron.GET({ headers: new Headers({ authorization: `Bearer ${secret}` }) } as never);
    expect((await run("wrong")).status).toBe(401);
    expect(await (await run()).json()).toMatchObject({ checked: 0, left: 0 });
    await all.updateMany({}, { $set: { nextCheckAt: new Date(0) } });
    await actions.setWatchingAction(form({ id: first.id, active: "no" }));
    const runs = await Promise.all([run(), run()]);
    const counts = await Promise.all(runs.map((r) => r.json()));
    expect(counts[0].checked + counts[1].checked).toBe(1);
    // Claimed means claimed.
    expect(await store.claimSite(first.id, new Date())).not.toBeNull();
    expect(await store.claimSite(first.id, new Date())).toBeNull();
  });
});
