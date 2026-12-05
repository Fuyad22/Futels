import { describe, expect, it } from "vitest";
import { againstNormal, normalOn, trendPerDecade } from "@/lib/climate/normals";

const months = Array.from({ length: 12 }, (_, m) => ({ hi: 20 + m, lo: 10 + m, rain: 10, wet: 1 }));

describe("Futels Climate normals", () => {
  it("reads a month's normal on its middle day and blends between months", () => {
    expect(normalOn(months, "2026-03-16")).toEqual({ hi: 22, lo: 12 }); // March is 31 days: its middle is the 16th
    const end = normalOn(months, "2026-03-31");
    expect(end.hi).toBeGreaterThan(22);
    expect(end.hi).toBeLessThan(23);
    // December blends into January (which is cooler here), and January back into December.
    expect(normalOn(months, "2026-12-31").hi).toBeLessThan(31);
    expect(normalOn(months, "2026-01-01").hi).toBeGreaterThan(20);
  });

  it("compares a forecast with normal, ignoring days without a high", () => {
    const days = [
      { date: "2026-03-16", max: 24, min: 11, rain: 0, wind: 5, symbol: "clearsky_day" },
      { date: "2026-03-16", max: null, min: 13, rain: 0, wind: 5, symbol: "clearsky_day" },
    ];
    expect(againstNormal(months, days)).toEqual({ day: 2, night: 0 });
    expect(againstNormal(months, [])).toEqual({ day: null, night: null });
  });

  it("gives the trend per 10 years", () => {
    expect(trendPerDecade([25, 25.02, 25.04, 25.06, 25.08])).toBeCloseTo(0.2, 6);
    expect(trendPerDecade([25, 25, 25])).toBe(0);
  });
});
