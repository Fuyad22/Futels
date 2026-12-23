import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DISTRICTS } from "@/lib/climate/districts";

// The list of unions, paurashavas and city areas (scripts/build-unions.mjs). Its ids are permanent: they end up in
// people's saved choices and in weather boxes on other sites.
type Place = [id: string, kind: "u" | "p" | "c", group: number, bn: string, en: string, lat: number, lon: number];
const list = JSON.parse(readFileSync("src/data/bd-unions.json", "utf8")) as { groups: [string, string, string][]; places: Place[]; units: number[] };
const pickers = JSON.parse(readFileSync("public/data/bd-unions.json", "utf8")) as { districts: Record<string, [string, string, [string, string, string, string?][]][]> };
const boundaries = JSON.parse(readFileSync("src/data/bd-places.json", "utf8")) as { units: unknown[] };
const find = (id: string) => list.places.find((p) => p[0] === id);

describe("the list of unions", () => {
  it("covers every district and every boundary, with no id used twice", () => {
    expect(new Set(list.groups.map((g) => g[0]))).toEqual(new Set(DISTRICTS.map((d) => d.key)));
    expect(new Set(list.places.map((p) => p[0])).size).toBe(list.places.length);
    expect(list.units).toHaveLength(boundaries.units.length);
    expect(list.units.every((i) => list.places[i])).toBe(true);
  });

  it("gives every place a Bangla name and a point in Bangladesh", () => {
    for (const [id, , , bn, en, lat, lon] of list.places) {
      expect(bn, id).toMatch(/^[\u0980-\u09ff][\u0980-\u09ff .,\-–']*$/);
      expect(en, id).toMatch(/^[A-Za-z]/);
      expect(lat > 20.5 && lat < 26.7 && lon > 88 && lon < 92.7, id).toBe(true);
    }
  });

  it("keeps known places where they are", () => {
    expect(find("u882")?.[3]).toBe("সেন্ট মার্টিন");
    expect(list.groups[find("u882")![2]][0]).toBe("coxsbazar");
    expect(list.groups[find("u1820")![2]][0]).toBe("kushtia"); // the boundary file has Malihad in Chuadanga
  });

  it("tells the upazilas of a district apart, in both languages", () => {
    // The map still has Osmaninagar inside Balaganj, which once gave Sylhet two upazilas called Balaganj in English.
    for (const at of [1, 2] as const) {
      const names = list.groups.map((g) => `${g[0]} ${g[at]}`);
      expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]);
    }
  });

  it("offers the pickers the same places", () => {
    const ids = Object.values(pickers.districts).flatMap((upazilas) => upazilas.flatMap((u) => u[2].map((p) => p[0])));
    expect(ids.sort()).toEqual(list.places.map((p) => p[0]).sort());
  });
});
