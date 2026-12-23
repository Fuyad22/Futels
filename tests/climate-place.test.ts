import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { summarise, type MetResponse } from "@/lib/climate/met";
import { nowAt } from "@/lib/climate/now";
import { getPlaceClimate } from "@/lib/climate/place";
import { foldName, placeQuery, rankOf } from "@/lib/climate/place-search";
import { findPlace, placeOfUnit, searchPlaces } from "@/lib/climate/unions";
import { lookupUnit } from "@/lib/places";
// A real MET Norway forecast for Dhaka (Data from MET Norway, CC BY 4.0), fetched at 1 am Dhaka time on 5 December 2026.
import dhaka from "./fixtures/met-dhaka.json";

const met = dhaka as unknown as MetResponse;
const start = Date.parse(met.properties.timeseries[0].time);
const MINUTE = 60_000, HOUR = 60 * MINUTE;

describe("the weather right now", () => {
  const d = summarise(met, 24);

  it("sends the coming hours, only while the forecast is hourly", () => {
    expect(summarise(met).hours).toHaveLength(4);
    expect(d.hours).toHaveLength(24);
    expect(d.hours![0]).toMatchObject({ ...d.now, time: met.properties.timeseries[0].time });
    for (let i = 1; i < 24; i++) expect(Date.parse(d.hours![i].time) - Date.parse(d.hours![i - 1].time)).toBe(HOUR);
    const all = summarise(met, 500).hours!;
    expect(Date.parse(all.at(-1)!.time) - start).toBe((all.length - 1) * HOUR);
  });

  it("moves with the clock from one hour to the next", () => {
    const [a, b] = d.hours!;
    expect(nowAt(d, start)).toMatchObject({ temp: a.temp, humidity: a.humidity, symbol: a.symbol });
    expect(nowAt(d, start + HOUR)).toMatchObject({ temp: b.temp, symbol: b.symbol });
    const half = nowAt(d, start + HOUR / 2)!;
    expect(half.temp).toBeCloseTo((a.temp + b.temp) / 2, 0);
    expect(half.symbol).toBe(a.symbol);
    // Seven hours later (a phone without internet): that hour's weather, not the one from the start.
    expect(nowAt(d, start + 7 * HOUR)).toMatchObject({ temp: d.hours![7].temp, symbol: d.hours![7].symbol });
  });

  it("draws a coming day as a day, also when its last hours are after sunset", () => {
    const days = d.days.filter((day) => !day.night);
    expect(days.length).toBeGreaterThan(4);
    expect(days.filter((day) => day.symbol.endsWith("_night"))).toEqual([]);
  });

  it("never shows a forecast that has run out as the weather now", () => {
    expect(nowAt(d, start + 23 * HOUR + 59 * MINUTE)).not.toBeNull();
    expect(nowAt(d, start + 24 * HOUR)).toBeNull();
    expect(nowAt(d, start + 9 * 24 * HOUR)).toBeNull();
    expect(nowAt(d, start - 5 * MINUTE)).toEqual(d.now); // a clock a little behind
    expect(nowAt({ now: d.now }, start + 5 * HOUR)).toEqual(d.now); // an answer from before the hours were added
  });
});

describe("places below the district", () => {
  it("finds a union, a city area and a district town by id", () => {
    expect(findPlace("u2433")).toMatchObject({ kind: "union", en: "Nishanbaria", upazila: { en: "Taltali" }, district: "barguna" });
    expect(findPlace("barguna")).toMatchObject({ kind: "district", id: "barguna", upazila: null, district: "barguna" });
    for (const id of ["", "u0", "U2433", "atlantis", "__proto__", "constructor"]) expect(findPlace(id), id).toBeNull();
  });

  it("knows which place a location is in", () => {
    const at = (lat: number, lon: number) => placeOfUnit(lookupUnit(lat, lon));
    expect(at(23.7925, 90.4078)).toMatchObject({ kind: "city", en: "Gulshan", district: "dhaka" });
    expect(at(20.623, 92.323)).toMatchObject({ id: "u882", district: "coxsbazar" }); // St Martin's island
  });

  it("finds names the way people type them", () => {
    expect(foldName("নিশানবাড়িয়া")).toBe(foldName("নিশানবাড়ীয়া"));
    expect(foldName("লক্ষ্মীপুর")).toBe(foldName("লক্ষীপুর"));
    expect(foldName("Nishan Bari-a")).toBe(foldName("nishanbaria"));
    expect(foldName("বাড়ি")).toBe(foldName("বারি")); // ড় typed as one letter or as two
    expect(foldName("বা\u09dcি")).toBe(foldName("বারি"));
    expect(["barguna", "bar", "guna", "dhaka"].map((q) => rankOf(q, ["barguna"]))).toEqual([0, 1, 2, null]);
    expect(placeQuery("  , ")).toBeNull();
    expect(placeQuery("ইউনিয়ন")).toBeNull();
    expect(searchPlaces("Nishanbaria", null, 5)[0].en).toBe("Nishanbaria");
    expect(searchPlaces("নিশানবাড়িয়া", "barguna", 5)[0]).toMatchObject({ id: "u2433" });
    // There are many Nishanbarias: the upazila or the district tells them apart, and "union" isn't part of the name.
    expect(searchPlaces("Nishanbaria, Barguna", null, 5)[0]).toMatchObject({ id: "u2433" });
    expect(searchPlaces("নিশানবাড়িয়া ইউনিয়ন বরগুনা", null, 5)[0]).toMatchObject({ id: "u2433" });
    // Savar itself, then what is in Savar upazila, before names that only have "savar" in them (Sarishabari).
    const savar = searchPlaces("Savar", null, 200);
    expect(savar[0].en).toBe("Savar");
    const lastInSavar = savar.findLastIndex((p) => p.upazila?.en === "Savar");
    expect(lastInSavar).toBeGreaterThan(8);
    expect(savar.slice(0, lastInSavar + 1).every((p) => p.upazila?.en === "Savar" || p.en.startsWith("Savar") || p.en.startsWith("Sabar"))).toBe(true);
    // An upazila's name gives its unions; a district without a query, all of its places.
    expect(searchPlaces("Taltali", "barguna", 50).every((p) => p.upazila?.en === "Taltali")).toBe(true);
    expect(searchPlaces("", "meherpur", 500)).toHaveLength(20);
    expect(searchPlaces("Atlantis", null, 5)).toEqual([]);
  });
});

describe("asking MET Norway for one place", () => {
  const calls: { url: string; since: string | null }[] = [];
  let status = 200;
  beforeEach(() => {
    calls.length = 0;
    status = 200;
    vi.useFakeTimers({ now: start + 10 * MINUTE, toFake: ["Date"] });
    vi.stubGlobal("fetch", async (url: string, init: { headers: Record<string, string> }) => {
      calls.push({ url, since: init.headers["If-Modified-Since"] ?? null });
      return new Response(status === 200 ? JSON.stringify({ ...met, geometry: { coordinates: [90, 22, 3] } }) : null, {
        status,
        headers: { expires: new Date(Date.now() + 30 * MINUTE).toUTCString(), "last-modified": "Sat, 05 Dec 2026 18:30:00 GMT" },
      });
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("asks once until MET's own time is up, then only whether it has changed", async () => {
    const union = findPlace("u2433")!;
    const [first, same] = await Promise.all([getPlaceClimate(union), getPlaceClimate(union)]);
    expect(calls).toEqual([{ url: `https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=${union.lat.toFixed(4)}&lon=${union.lon.toFixed(4)}`, since: null }]);
    expect(same.data).toBe(first.data);
    expect(first.data).toMatchObject({ place: { id: "u2433", height: 3 }, now: { temp: expect.any(Number) } });
    vi.setSystemTime(Date.now() + 29 * MINUTE);
    await getPlaceClimate(union);
    expect(calls).toHaveLength(1);
    vi.setSystemTime(Date.now() + 2 * MINUTE);
    status = 304;
    const later = await getPlaceClimate(union);
    expect(calls[1].since).toBe("Sat, 05 Dec 2026 18:30:00 GMT");
    expect(later.data.days).toEqual(first.data.days);
    expect(Date.parse(later.data.fetchedAt)).toBeGreaterThan(Date.parse(first.data.fetchedAt));
  });

  it("doesn't keep a failure", async () => {
    const union = findPlace("u2434") ?? findPlace("u882")!;
    status = 503;
    await expect(getPlaceClimate(union)).rejects.toThrow("503");
    status = 200;
    await expect(getPlaceClimate(union)).resolves.toMatchObject({ data: { place: { id: union.id } } });
  });
});
