import { describe, expect, it } from "vitest";
import { emi } from "@/components/loan-calculator";

// The Finance page's loan calculator: the standard equal monthly instalment (EMI) formula.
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

  it("costs more in total than the loan when there is interest", () => {
    expect(emi(500_000, 14, 36) * 36).toBeGreaterThan(500_000);
  });
});
