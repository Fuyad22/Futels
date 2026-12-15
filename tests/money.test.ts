import { describe, expect, it } from "vitest";
import { emi, loan, profit, savings, toNumber } from "@/lib/money";

// The Finance page's money desk: profit, loan instalment and savings.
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
