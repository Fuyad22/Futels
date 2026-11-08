import { describe, expect, it } from "vitest";
import { describe as describePlace, lookupPlace } from "@/lib/places";

describe("place names for the farmer app", () => {
  it("reads union, paurashava and ward names", () => {
    expect(describePlace("Bhatera", "Kulaura", "Moulvibazar")).toEqual({ kind: "union", name: "Bhatera", upazila: "Kulaura", district: "Moulvibazar" });
    expect(describePlace("Maulvibazar Paurashava", "Moulvibazar Sadar")).toMatchObject({ kind: "paurashava", name: "Maulvibazar" });
    expect(describePlace("Ward No-02 (part)", null)).toMatchObject({ kind: "ward", name: "2" });
    expect(describePlace("Ward No-98 (Rest. Area)", null)).toMatchObject({ kind: "ward", name: "98" });
    expect(describePlace("Auskandi (part)", "Nabiganj")).toMatchObject({ kind: "union", name: "Auskandi" });
  });

  it("finds a place inside a small map", () => {
    const square = [0, 0, 10, 0, 10, 10, 0, 10];
    const hole = [4, 4, 6, 4, 6, 6, 4, 6];
    const file = { source: "test", scale: 1, units: [{ n: "Testpur", u: "Up", d: "Dist", b: [0, 0, 10, 10] as [number, number, number, number], p: [[square, hole]] }] };
    expect(lookupPlace(2, 2, file)).toMatchObject({ name: "Testpur" });
    expect(lookupPlace(5, 5, file)).toBeNull(); // inside the hole
    expect(lookupPlace(20, 20, file)).toBeNull();
  });

  it("names real places in Bangladesh and nothing outside it", () => {
    expect(lookupPlace(23.7104, 90.4074)).not.toBeNull(); // Dhaka
    expect(lookupPlace(24.3746, 91.4157)?.district).toBeTruthy(); // Habiganj area
    expect(lookupPlace(51.5072, -0.1276)).toBeNull(); // London
    expect(lookupPlace(21.0, 89.0)).toBeNull(); // Bay of Bengal
  });
});
