import { describe, expect, it } from "vitest";
import { emi, loan, nearest, outOfHundred, profit, savings, stops, toNumber } from "@/lib/money";

// The sums of the Finance page's coin tray: profit, loan instalment and savings.
describe("toNumber", () => {
  it("reads Bangla and English digits and ignores commas and ৳", () => {
    expect(toNumber("৳১২,০০০")).toBe(12_000);
    expect(toNumber("12,500")).toBe(12_500);
    expect(toNumber("")).toBe(0);
  });
});

describe("profit", () => {
  it("works out a month's profit and the break-even point", () => {
    const p = profit(60, 100, 500, 12_000);
    expect(p.perItem).toBe(40);
    expect(p.margin).toBe(40);
    expect(p.monthly).toBe(8_000);
    expect(p.breakEven).toBe(300);
  });

  it("has no break-even point when each sale loses money", () => {
    expect(profit(120, 100, 500, 12_000).breakEven).toBeNull();
  });
});

describe("emi", () => {
  it("matches the textbook answer for ৳5,00,000 at 14% over 36 months", () => {
    expect(emi(500_000, 14, 36)).toBeCloseTo(17_088.6, 0);
  });

  it("splits the loan evenly when there is no interest", () => {
    expect(emi(120_000, 0, 12)).toBe(10_000);
  });

  it("returns 0 for an empty loan or no months", () => {
    expect(emi(0, 14, 36)).toBe(0);
    expect(emi(500_000, 14, 0)).toBe(0);
  });
});

describe("loan", () => {
  it("owes nothing at the end and pays more than it borrowed", () => {
    const l = loan(500_000, 14, 36);
    expect(l.owedByYear).toHaveLength(3);
    expect(l.owedByYear[2]).toBeCloseTo(0, 0);
    expect(l.owedByYear[0]).toBeLessThan(500_000);
    expect(l.totalPaid).toBeGreaterThan(500_000);
  });
});

describe("savings", () => {
  it("adds nothing on top with no profit rate", () => {
    const s = savings(1_000, 0, 2);
    expect(s.total).toBe(24_000);
    expect(s.earned).toBe(0);
  });

  it("grows ৳1,000 a month at 8% for 5 years to about ৳73,900", () => {
    const s = savings(1_000, 8, 5);
    expect(s.deposited).toBe(60_000);
    expect(s.total).toBeGreaterThan(73_000);
    expect(s.total).toBeLessThan(74_500);
    expect(s.byYear).toHaveLength(5);
  });
});

describe("outOfHundred", () => {
  it("always adds up to a hundred, with the spare ones going to whoever was cut the most", () => {
    expect(outOfHundred([30_000, 12_000, 8_000])).toEqual([60, 24, 16]);
    expect(outOfHundred([1, 1, 1])).toEqual([34, 33, 33]);
    expect(outOfHundred([500_000, 115_190])).toEqual([81, 19]);
    for (const parts of [[1, 999_999], [0.1, 0.2, 0.7], [7, 11, 13, 17], [1e-9, 1], [2, 3, 1e12]]) expect(outOfHundred(parts).reduce((a, b) => a + b, 0)).toBe(100);
  });

  it("gives nothing for nothing, and never counts a loss as a share", () => {
    expect(outOfHundred([0, 0])).toEqual([0, 0]);
    expect(outOfHundred([50, -10, Number.NaN])).toEqual([100, 0, 0]);
  });
});

describe("the stops of a slider", () => {
  it("go up all the way, small steps first, and end at the largest number", () => {
    for (const [min, max] of [[1, 50_000], [500, 2_000_000], [10_000, 10_000_000], [100, 200_000]]) {
      const all = stops(min, max);
      expect([all[0], all.at(-1)]).toEqual([min, max]);
      expect(all.length).toBeLessThan(420);
      for (let i = 1; i < all.length; i++) {
        expect(all[i]).toBeGreaterThan(all[i - 1]);
        if (all[i - 1] >= 100) expect(all[i] / all[i - 1]).toBeLessThan(1.051);
        expect(Number.isInteger(all[i])).toBe(true);
      }
    }
    expect(stops(1, 1_000)).toEqual(expect.arrayContaining([60, 100, 105, 200, 210, 990, 1_000]));
  });

  it("find the closest one to a typed number", () => {
    const all = stops(1, 50_000);
    expect(all[nearest(all, 60)]).toBe(60);
    expect(all[nearest(all, 103)]).toBe(105);
    expect(all[nearest(all, 9_999_999)]).toBe(50_000);
    expect(nearest(all, 0)).toBe(0);
  });
});
