import { describe, expect, it } from "vitest";
import { airLevel, checkAirUpload } from "@/lib/climate/air";
import { DISTRICTS } from "@/lib/climate/districts";

const upload = (over: Record<string, unknown> = {}) => ({
  source: "CAMS",
  run: "2026-12-05T00:00:00Z",
  fetchedAt: "2026-12-05T11:30:00Z",
  days: ["2026-12-05", "2026-12-06"],
  districts: Object.fromEntries(DISTRICTS.map((d) => [d.key, { pm25: [40.2, 130] }])),
  ...over,
});

describe("Futels Climate air quality", () => {
  it("uses the US EPA PM2.5 levels", () => {
    expect([0, 9, 9.04, 9.1, 35.4, 35.5, 55.5, 125.4, 125.5, 225.5, 900].map(airLevel)).toEqual([0, 0, 0, 1, 1, 2, 3, 3, 4, 5, 5]);
  });

  it("accepts exactly what the daily job sends", () => {
    expect(checkAirUpload(upload())?.districts.dhaka.pm25).toEqual([40.2, 130]);
  });

  it("refuses anything else", () => {
    const missing: Record<string, unknown> = { ...upload().districts };
    delete missing.dhaka;
    expect(checkAirUpload(upload({ districts: missing }))).toBeNull();
    expect(checkAirUpload(upload({ districts: { ...upload().districts, extra: { pm25: [1, 2] } } }))).toBeNull();
    expect(checkAirUpload(upload({ districts: { ...upload().districts, dhaka: { pm25: [1] } } }))).toBeNull();
    expect(checkAirUpload(upload({ districts: { ...upload().districts, dhaka: { pm25: [-1, 2] } } }))).toBeNull();
    expect(checkAirUpload(upload({ run: "yesterday" }))).toBeNull();
    expect(checkAirUpload(null)).toBeNull();
  });
});
