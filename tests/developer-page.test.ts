import { describe, expect, it } from "vitest";
import { FAQ, KINDS, kindLine, QUOTE, STEPS } from "@/lib/developer-page";
import { amount, BUYERS, daysOf, dueOf, GOODS, LEDGERS, ledgers, leftOf, LOW_STOCK, payOf, saveBill, SOLD_TODAY, sum } from "@/lib/ledgers";

describe("the sample ledgers on /futels-developer", () => {
  it("add up to what is written on the paper", () => {
    const { rows } = ledgers.sales;
    expect([sum(rows, (r) => r.price), sum(rows, (r) => r.paid), sum(rows, dueOf)]).toEqual([128700, 91500, 37200]);
    expect(ledgers.stock.rows.map(leftOf)).toEqual([25, 8, 16, 4, 16, 3, 13]);
    expect(sum(ledgers.staff.rows, payOf)).toBe(23350);
    expect(ledgers.staff.rows.every((r) => daysOf(r) <= 6 && r.days.length === 6)).toBe(true);
  });

  it("place every column inside the page, in order, without touching", () => {
    for (const ledger of LEDGERS) {
      for (const shape of ["wide", "tall"] as const) {
        let end = 0;
        for (const [key, from, to] of ledgers[ledger][shape] as [string, number, number, string][]) {
          expect(from, `${ledger} ${shape} ${key}`).toBeGreaterThanOrEqual(end);
          expect(to).toBeGreaterThan(from);
          end = to;
        }
        expect(end).toBeLessThan(1);
      }
    }
  });

  it("writes numbers the way Bangladesh does, in both languages", () => {
    expect(amount(128700, "bn")).toBe("১,২৮,৭০০");
    expect(amount(128700, "en")).toBe("1,28,700");
  });
});

describe("one bill, four places", () => {
  it("moves the stock, the dues and the day's sales together", () => {
    expect(saveBill({ price: 3800, stock: 25, due: 12000, count: 2, paid: "half" }))
      .toEqual({ total: 7600, cash: 3800, left: 23, low: false, due: 15800, today: SOLD_TODAY + 7600 });
    expect(saveBill({ price: 3700, stock: 4, due: 0, count: 1, paid: "all" })).toMatchObject({ left: 3, low: true, due: 0 });
    expect(saveBill({ price: 6200, stock: 16, due: 0, count: 1, paid: "none" })).toMatchObject({ cash: 0, due: 6200 });
  });

  it("uses the same stock and dues as the ledgers above it", () => {
    const left = Object.fromEntries(ledgers.stock.rows.map((r) => [r.name[1], leftOf(r)]));
    for (const goods of GOODS) expect(Object.values(left)).toContain(goods.stock);
    expect(BUYERS.find((b) => b.slug === "shapla")!.due).toBe(dueOf(ledgers.sales.rows.find((r) => r.name[1] === "Shapla Hotel")!));
    expect(BUYERS.find((b) => b.slug === "rahim")!.due).toBe(dueOf(ledgers.sales.rows.find((r) => r.name[1] === "Rahim Store")!));
    expect(LOW_STOCK).toBe(5);
  });

  it("never comes to a fraction of a taka", () => {
    for (const goods of GOODS) for (let count = 1; count <= goods.stock; count++) expect(Number.isInteger(saveBill({ ...goods, due: 0, count, paid: "half" }).cash)).toBe(true);
  });
});

describe("the words of /futels-developer", () => {
  it("start a message with the kind of business that was picked, and ignore anything else", () => {
    for (const kind of KINDS) for (const lang of ["bn", "en"] as const) expect(kindLine(kind.slug, lang)).toContain(kind.ask[lang]);
    for (const other of [undefined, "", "bank", ["shop", "factory"], "<script>", "__proto__"]) expect(kindLine(other, "bn")).toBeUndefined();
  });

  it("are filled in for both languages, Bangla in Bangla letters", () => {
    const texts = [
      ...KINDS.flatMap((k) => [k.name, k.ask, ...k.books.flatMap((b) => [b.book, b.soft])]),
      ...STEPS.flatMap((s) => [s.title, s.text]), ...QUOTE.flatMap((q) => [q.label, q.text]), ...FAQ.flatMap((f) => [f.q, f.a]),
    ];
    for (const text of texts) {
      expect(text.en).toMatch(/[A-Za-z]/);
      expect(text.en).not.toMatch(/[ঀ-৿]/);
      expect(text.bn).toMatch(/[ঀ-৿]/);
    }
  });
});
