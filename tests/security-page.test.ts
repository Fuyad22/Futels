import { existsSync, readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { translator } from "@/lib/i18n";
import { takeOutOfAddress } from "@/lib/private-address";
import { ALWAYS_F, GRADES, gradeOf, POINTS } from "@/lib/security-grade";
import {
  answer, exactLine, FAQ, fill, FIX_ORDER, fixesOf, FRONT, GRADE_WORDS, joined, LOCKS, lockOf, REPORT, SAMPLE_CHECKS, SAMPLE_HOLDS, SAMPLE_HOST, SERVICE,
  stateOf, wayUp,
} from "@/lib/security-page";
import { securityLine } from "@/lib/security-plans";
import { banglaNumbers, checkText, type Check, type CheckGroup, type CheckStatus } from "@/lib/security-scan";
import { siteWatchEmail } from "@/lib/site-watch-email";

const scanner = readFileSync("src/lib/security-scan.ts", "utf8");
const found = (id: string, group: CheckGroup, status: CheckStatus) => ({ id, group, status });
const BANGLA = /[\u0980-\u09ff]/;

describe("the scanner", () => {
  it("opens a new connection every time, or the certificate would be missing from the second check on", () => {
    expect(scanner).toContain("agent: false");
  });

  it("has every sentence in Bangla too", () => {
    const said = [...scanner.matchAll(/\b(?:title|detail|fix): "((?:[^"\\\\]|\\\\.)+)"/g)].map((m) => JSON.parse(`"${m[1]}"`) as string);
    expect(said.length).toBeGreaterThan(60);
    expect(said.filter((text) => !BANGLA.test(translator("bn")(text)))).toEqual([]);
  });
});

describe("the five locks", () => {
  it("cover every part of the check, and nothing else", () => {
    const groups = new Set([...scanner.matchAll(/group: "(\w+)"/g)].map((m) => m[1]));
    expect(new Set(LOCKS.map((l) => l.group))).toEqual(groups);
  });

  it("stand open for a problem and not quite shut for something to improve", () => {
    const checks = [found("https", "connection", "pass"), found("tls", "connection", "fail"), found("hsts", "headers", "warn"), found("referrer", "headers", "info"), found("cookies", "cookies", "info")];
    expect(lockOf(checks, "connection")).toEqual({ state: "open", toFix: 1, nothing: false });
    expect(lockOf(checks, "headers")).toEqual({ state: "loose", toFix: 1, nothing: false });
    expect(lockOf(checks, "cookies")).toEqual({ state: "shut", toFix: 0, nothing: true });
  });

  it("answer the question in the heading without promising more than a look from outside", () => {
    expect(answer([found("https", "connection", "pass"), found("cookies", "cookies", "info")], "en").join(" ")).toBe("From the outside, yes. Every lock holds.");
    expect(answer([found("tls", "connection", "fail"), found("hsts", "headers", "warn")], "en").join(" ")).toBe("Not yet. One lock is open.");
    expect(answer([found("hsts", "headers", "warn"), found("dmarc", "email", "warn")], "en").join(" ")).toBe("Almost. Two locks aren’t quite shut.");
    expect(answer(LOCKS.map((l) => found("x", l.group, "fail")), "en").join(" ")).toBe("Not yet. All five locks are open.");
    expect(answer([found("hsts", "headers", "warn")], "bn").join(" ")).toBe("প্রায়। একটা তালা পুরো লাগেনি।");
  });
});

describe("the grade", () => {
  const site = (changes: Record<string, CheckStatus> = {}) => Object.keys(POINTS).map((id) => ({ id, status: changes[id] ?? ("pass" as CheckStatus) }));

  it("counts every problem the scanner can find", () => {
    const problems = new Set([...scanner.matchAll(/id: "(\w+)", group: "\w+", status: (.+)/g)].filter((m) => /"(fail|warn)"/.test(m[2])).map((m) => m[1]));
    expect(problems.size).toBeGreaterThan(12);
    expect([...problems].filter((id) => !POINTS[id])).toEqual([]);
  });

  it("takes all the points for a problem, half for something to improve and none for a note", () => {
    expect(gradeOf(site())).toEqual({ score: 100, grade: "A", byPoints: "A" });
    expect(gradeOf(site({ mixed: "fail" })).score).toBe(94);
    expect(gradeOf(site({ csp: "warn" })).score).toBe(96);
    expect(gradeOf(site({ cookies: "info", spf: "info" })).score).toBe(100);
    expect(gradeOf(site({ csp: "warn", hsts: "warn", dmarc: "warn", spf: "warn" }))).toEqual({ score: 87, grade: "B", byPoints: "B" });
  });

  it("is F when the connection or a form isn't safe, whatever the points", () => {
    for (const id of ALWAYS_F) expect(gradeOf(site({ [id]: "fail" })).grade, id).toBe("F");
    expect(gradeOf(site({ forms: "fail" })).byPoints).toBe("A");
    expect(gradeOf(site({ certificate: "warn" })).grade).toBe("A");
  });

  it("says after how many fixes the next grades come", () => {
    expect(wayUp(site({ forms: "fail", mixed: "fail", redirect: "warn", dmarc: "warn", spf: "warn", cookies: "warn", hsts: "warn", csp: "warn" }))).toEqual([{ grade: "B", fixes: 1 }, { grade: "A", fixes: 5 }]);
    expect(wayUp(site({ csp: "warn" }))).toEqual([]); // already an A
    expect(wayUp(site({ https: "fail", dmarc: "warn" }))).toEqual([]); // over HTTPS there is more to check
    expect(wayUp([...SAMPLE_CHECKS, ...SAMPLE_HOLDS])).toEqual([{ grade: "A", fixes: 1 }]);
  });

  it("has its pictures", () => {
    for (const grade of GRADES) for (const file of [`grade-${grade}`, `grade-${grade}-s`, `rung-${grade}`]) expect(existsSync(`public/media/security/${file.toLowerCase()}.webp`), file).toBe(true);
  });
});

describe("the report", () => {
  it("has a place in the order for everything the scanner can find", () => {
    const ids = new Set([...scanner.matchAll(/id: "(\w+)", group/g)].map((m) => m[1]));
    expect(ids.size).toBeGreaterThan(15);
    expect([...ids].filter((id) => !FIX_ORDER.includes(id))).toEqual([]);
  });

  it("puts open locks first, then the order that helps visitors most, and leaves the rest out", () => {
    const checks = [found("csp", "headers", "warn"), found("dmarc", "email", "warn"), found("forms", "content", "fail"), found("https", "connection", "pass"), found("caa", "connection", "info"), found("certificate", "connection", "warn")];
    expect(fixesOf(checks).map((c) => c.id)).toEqual(["forms", "certificate", "dmarc", "csp"]);
  });

  it("finds the line to copy in both languages", () => {
    const fixes = [...scanner.matchAll(/fix: ("(?:[^"\\]|\\.)*")/g)].map((m) => JSON.parse(m[1]) as string);
    const lines = fixes.map((fix) => [exactLine(fix)?.[1], exactLine(translator("bn")(fix))?.[1]]);
    expect(lines.filter(([en]) => en)).toHaveLength(8);
    for (const [en, bn] of lines) expect(bn).toBe(en);
    expect(exactLine("Add a TXT record at _dmarc.a.com: v=DMARC1; p=quarantine; rua=mailto:you@a.com")).toEqual(["Add a TXT record at _dmarc.a.com: ", "v=DMARC1; p=quarantine; rua=mailto:you@a.com", ""]);
    expect(exactLine("Renew it now, and turn on automatic renewal.")).toBeNull();
  });

  it("shows a sample made only of the scanner's own sentences, with the statuses it really gives", () => {
    for (const check of SAMPLE_CHECKS) {
      for (const text of [check.title, check.detail, check.fix!]) {
        expect(scanner, text).toContain(JSON.stringify(text));
        expect(translator("bn")(text), text).toMatch(BANGLA);
      }
      const { title, detail, fix } = checkText(check, translator("en"));
      expect(`${title} ${detail} ${fix}`).not.toMatch(/[{}]/);
    }
    expect(SAMPLE_CHECKS.map((c) => stateOf(c.status))).toEqual(["open", "loose", "loose"]);
    expect(checkText(banglaNumbers(SAMPLE_CHECKS[1] as Check), translator("bn")).title).toContain("৬");
  });

  it("shows the alert email the way it is really written", () => {
    for (const lang of ["bn", "en"] as const) {
      const email = siteWatchEmail(SAMPLE_HOST, lang, { certificate: SAMPLE_CHECKS[1], worse: [] }, new Date("2026-12-20T02:31:00Z"));
      const [intro, item, report, help] = email.text.split("\n\n");
      expect(intro).toContain(SAMPLE_HOST);
      expect(intro).toContain(lang === "bn" ? "৮:৩১" : "8:31");
      expect(item.startsWith("- ")).toBe(true);
      expect(report).toContain("https://");
      expect(help).toContain(lang === "bn" ? "রিপ্লাই" : "reply");
    }
  });
});

describe("the words of /futels-security", () => {
  it("are there in both languages, with the same blanks to fill in", () => {
    const blanks = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort().join();
    const texts = [...Object.values(FRONT), ...Object.values(REPORT), ...Object.values(GRADE_WORDS), ...SERVICE, ...FAQ.flatMap((f) => [f.q, f.a]), ...LOCKS.flatMap((l) => [l.name, l.hint, l.stands])];
    for (const text of texts) {
      expect(text.bn, text.en).toMatch(BANGLA);
      expect(blanks(text.bn), text.en).toBe(blanks(text.en));
    }
    expect(fill("{host}: {n}", { host: "a.com" })).toBe("a.com: {n}");
  });

  it("keep a Bangla ending on the line of its word", () => {
    expect(joined("futels.com-এর SPF-এ, ১০০-তে, https://-এ")).toBe("futels.com-\u2060এর SPF-\u2060এ, ১০০-\u2060তে, https://-\u2060এ");
    expect(joined("আদান-প্রদান, X-Frame-Options")).toBe("আদান-প্রদান, X-Frame-Options");
  });

  it("start a message with the plan or the website that was picked, and ignore anything else", () => {
    expect(securityLine("watch", undefined, "en")).toBe("I’d like to start the Watch plan.");
    expect(securityLine(undefined, "YourShop.com.bd", "bn")).toBe("আমার ওয়েবসাইট: yourshop.com.bd");
    expect(securityLine("guard", "shop.com", "en")).toBe("I’d like to start the Guard plan.\nMy website: shop.com");
    for (const other of [undefined, "", "shop", "a b.com", "http://shop.com/x", "shop.com\nHello", "<b>.com", ["shop.com"], `${"a".repeat(260)}.com`]) expect(securityLine(other, other, "en")).toBeUndefined();
  });
});

describe("a website's address in a link", () => {
  const opened = (address: string, name: "url" | "site") => {
    const window: { futelsSite?: string } = {};
    let shown = address;
    runInNewContext(takeOutOfAddress(name), { URL, window, location: { href: address }, history: { state: null, replaceState: (_state: unknown, _title: string, to: string) => { shown = to; } } });
    return [window.futelsSite, shown];
  };

  it("leaves the address bar before Google's tag can report it", () => {
    expect(opened("https://www.futels.com/futels-security?url=yourshop.com", "url")).toEqual(["yourshop.com", "https://www.futels.com/futels-security"]);
    expect(opened("https://www.futels.com/en/contact?topic=security&site=yourshop.com#form", "site")).toEqual(["yourshop.com", "https://www.futels.com/en/contact?topic=security#form"]);
    expect(opened("https://www.futels.com/futels-security?x=1", "url")).toEqual([undefined, "https://www.futels.com/futels-security?x=1"]);
  });
});
