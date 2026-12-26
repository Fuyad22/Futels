import { describe, expect, it } from "vitest";
import { FINANCE_FAQ, FINANCE_SOON, LOAN_PAPERS, NEEDS, needLine } from "@/lib/finance";
import { FIELDS, placesOf, READ, readLoan, readProfit, readSavings, startValues, TAB_NAMES, TABS, TIPS, type Metal, type Reading, type Values } from "@/lib/money-tray";
import { BB_POLICY_RATES, policyRate } from "@/lib/policy-rate";

const coins = (r: Reading, metal: Metal) => placesOf(r.groups).filter((place) => place === metal).length;
const shop = (changes: Values = {}) => ({ ...startValues("profit"), ...changes });
const big = (r: Reading) => r.main.replace("{n}", String(Math.round(r.n)));

describe("the coin tray on /finance", () => {
  it("opens with 60 taka for the goods, 24 for the fixed costs and 16 that are yours", () => {
    const r = readProfit(shop(), "en");
    expect([coins(r, "copper"), coins(r, "steel"), coins(r, "gold")]).toEqual([60, 24, 16]);
    expect(big(r)).toBe("You keep ৳16");
    expect(r.small).toContain("৳8,000 profit a month");
    expect(r.note).toContain("৳40 on each item");
    expect(r.note).toContain("first 300");
    expect(readProfit(shop(), "bn").small).toContain("৮,০০০ টাকা");
  });

  it("suggests a price that really leaves what it says", () => {
    for (const v of [shop(), shop({ cost: 95 }), shop({ units: 200 }), shop({ cost: 1_250, price: 1_400, units: 40 }), shop({ fixed: 0, cost: 90 })]) {
      const { idea } = readProfit(v, "en");
      if (!idea) continue;
      const after = readProfit({ ...v, ...idea.set }, "en");
      expect(idea.set.price).toBeGreaterThan(v.price);
      expect(idea.text).toContain(`you keep ৳${coins(after, "gold")} of every`);
      expect(big(after)).toBe(`You keep ৳${coins(after, "gold")}`);
    }
    expect(readProfit(shop(), "en").idea?.set).toEqual({ price: 105 });
  });

  it("has no gold when you lose money, and the hundred is still a hundred", () => {
    const short = readProfit(shop({ units: 200 }), "en"); // sells 20,000; goods 12,000; fixed 12,000
    expect([coins(short, "copper"), coins(short, "steel"), coins(short, "gold")]).toEqual([60, 40, 0]);
    expect(big(short)).toBe("You lose ৳20");
    expect(short.groups.at(-1)).toMatchObject({ metal: "none", coins: 0, share: "৳20", name: "Out of pocket", amount: "৳4,000 a month" });
    const under = readProfit(shop({ price: 50 }), "en");
    expect([coins(under, "copper"), coins(under, "gold")]).toEqual([100, 0]);
    expect(under.note).toContain("selling more only loses more");
  });

  it("says something sensible at the edges", () => {
    expect(big(readProfit(shop({ units: 0 }), "en"))).toBe("Nothing sold yet");
    expect(placesOf(readProfit(shop({ price: 0 }), "en").groups).every((place) => place === "none")).toBe(true);
    expect(big(readProfit(shop({ units: 300 }), "en"))).toBe("You keep nothing");
    expect(big(readProfit(shop({ units: 301 }), "en"))).toBe("You keep less than ৳1");
    expect(big(readProfit(shop({ units: 299 }), "en"))).toBe("You lose less than ৳1");
    expect(big(readProfit(shop({ units: 10 }), "en"))).toBe("You lose ৳11600 a month");
    expect(big(readLoan({ amount: 0, rate: 14, months: 36 }, "en"))).toBe("How big is the loan?");
    expect(readLoan({ amount: 100_000, rate: 0, months: 12 }, "en").groups).toHaveLength(1);
    expect(readSavings({ perMonth: 1_000, rate: 0, years: 2 }, "en").small).toContain("no profit");
  });

  it("splits a loan into the loan and its interest, and a saving into what you put in and the profit", () => {
    const l = readLoan(startValues("loan"), "en");
    expect([coins(l, "steel"), coins(l, "copper"), coins(l, "gold")]).toEqual([81, 19, 0]);
    expect(Math.round(l.n)).toBe(17_089);
    expect(l.idea?.set).toEqual({ months: 24 });
    expect(l.years?.rows).toHaveLength(3);
    const s = readSavings(startValues("savings"), "en");
    expect([coins(s, "steel"), coins(s, "gold")]).toEqual([81, 19]);
    expect(s.idea?.set).toEqual({ perMonth: 2_500 });
    expect(s.years?.rows).toHaveLength(5);
  });

  it("never breaks, whatever is typed: a full or an empty tray, and no broken numbers in the words", () => {
    const some = [0, 1, 3, 59.5, 100, 12_345, 10_000_000];
    for (const tab of TABS) {
      const [a, b, c, d] = FIELDS[tab];
      for (const w of some) for (const x of some) for (const y of some) for (const z of d ? some : [0]) {
        const v = { [a.key]: Math.min(w, a.most), [b.key]: Math.min(x, b.most), [c.key]: Math.min(y, c.most), ...(d ? { [d.key]: Math.min(z, d.most) } : {}) };
        for (const lang of ["bn", "en"] as const) {
          const r = READ[tab](v, lang);
          const taken = r.groups.reduce((sum, g) => sum + g.coins, 0);
          expect(taken === 0 || taken === 100, `${tab} ${JSON.stringify(v)} takes ${taken}`).toBe(true);
          expect(r.groups.every((g) => g.coins >= 0 && Number.isInteger(g.coins))).toBe(true);
          const words = [r.main, r.small, r.note, r.idea?.text, ...r.groups.flatMap((g) => [g.share, g.name, g.amount])].join(" ");
          expect(words, `${tab} ${JSON.stringify(v)}`).not.toMatch(/NaN|undefined|null|Infinity|∞|-0|৳-|-\d/);
          expect(Number.isFinite(r.n)).toBe(true);
          if (lang === "bn") expect(words.replace("{n}", ""), `${tab} ${JSON.stringify(v)}`).not.toMatch(/[A-Za-z0-9]/);
        }
      }
    }
  }, 20_000);

  it("starts every slider on one of its own stops", () => {
    for (const tab of TABS) for (const f of FIELDS[tab]) expect(f.stops, f.key).toContain(f.start);
  });
});

describe("Bangladesh Bank's policy rate", () => {
  it("shows the rate of the day, and the next one while it is still coming", () => {
    expect(policyRate("2026-12-26")).toEqual({ now: { percent: "9.50", from: "2026-08-02" }, next: { percent: "9.00", from: "2027-01-03" } });
    expect(policyRate("2027-01-02").now.percent).toBe("9.50");
    expect(policyRate("2027-01-03").now.percent).toBe("9.00");
    expect(policyRate("2020-01-01").now).toBe(BB_POLICY_RATES[0]);
    expect(policyRate("2099-01-01")).toEqual({ now: BB_POLICY_RATES.at(-1), next: undefined });
    expect(BB_POLICY_RATES.map((r) => r.from)).toEqual(BB_POLICY_RATES.map((r) => r.from).sort());
  });
});

describe("the words of /finance", () => {
  it("start a message with the worry that was picked, and ignore anything else", () => {
    for (const need of NEEDS) for (const lang of ["bn", "en"] as const) expect(needLine(need.slug, lang)).toBe(need.ask[lang]);
    for (const other of [undefined, "", "loan", ["budget", "pricing"], "<script>", "__proto__"]) expect(needLine(other, "bn")).toBeUndefined();
  });

  it("are filled in for both languages, Bangla in Bangla letters", () => {
    const texts = [
      ...NEEDS.flatMap((n) => [n.worry, n.name, n.gets, n.ask]), ...LOAN_PAPERS,
      ...FINANCE_SOON.flatMap((s) => [s.name, s.text]), ...FINANCE_FAQ.flatMap((f) => [f.q, f.a]), ...Object.values(TAB_NAMES), ...Object.values(TIPS),
      ...TABS.flatMap((tab) => FIELDS[tab].map((f) => f.label)),
    ];
    for (const text of texts) {
      expect(text.en).toMatch(/[A-Za-z]/);
      expect(text.en).not.toMatch(/[ঀ-৿]/);
      expect(text.bn).toMatch(/[ঀ-৿]/);
    }
  });
});
