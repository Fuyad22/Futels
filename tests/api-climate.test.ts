import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { operation } from "@/lib/api/services";
import { embedHtml, readEmbedOptions, type EmbedOptions } from "@/lib/climate/embed";
import { EMBED_POLICY, EMBED_SCRIPT } from "@/lib/climate/embed-policy";
import { placeWhere } from "@/lib/climate/place-names";
import { findPlace } from "@/lib/climate/unions";
import { summarise, type MetResponse } from "@/lib/climate/met";
// A real MET Norway forecast for Dhaka (Data from MET Norway, CC BY 4.0), fetched at 1 am Dhaka time on 5 December 2026.
import dhaka from "./fixtures/met-dhaka.json";

const met = dhaka as unknown as MetResponse;
const start = Date.parse(met.properties.timeseries[0].time);
const HOUR = 3600_000;

describe("union weather in the API", () => {
  const upstream = vi.fn(async () => new Response(JSON.stringify(met), { headers: { expires: new Date(start + 30 * 60_000).toUTCString(), "last-modified": new Date(start).toUTCString() } }));
  beforeEach(() => {
    vi.useFakeTimers({ now: start, toFake: ["Date"] });
    vi.stubGlobal("fetch", upstream);
    vi.stubEnv("MONGODB_URI", "");
    upstream.mockClear();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });
  const run = async (tool: string, input: Record<string, unknown>) => (await operation(tool)!.run(input)) as Record<string, never>;

  it("finds places by name, by district, or both", async () => {
    const { places, more } = (await run("find_places", { q: "Nishanbaria, Barguna" })) as unknown as { places: { id: string }[]; more: boolean };
    expect(places[0]).toEqual({ id: "u2433", kind: "union", en: "Nishanbaria", bn: "নিশানবাড়ীয়া", upazila: { bn: "তালতলি", en: "Taltali" }, district: "barguna", lat: expect.any(Number), lon: expect.any(Number) });
    expect(more).toBe(false);
    const all = (await run("find_places", { district: "Barguna" })) as unknown as { places: { district: string }[] };
    expect(all.places.length).toBeGreaterThan(30);
    expect(all.places.every((p) => p.district === "barguna")).toBe(true);
    const many = (await run("find_places", { q: "pur" })) as unknown as { places: unknown[]; more: boolean };
    expect(many.places).toHaveLength(100);
    expect(many.more).toBe(true);
    await expect(run("find_places", {})).rejects.toMatchObject({ status: 400, code: "missing_parameter" });
  });

  it("gives one union's weather for the minute it is asked", async () => {
    vi.setSystemTime(start + 20 * 60_000); // 20 minutes into the first hour
    const answer = await run("get_weather", { place: "u2433" });
    expect(upstream).toHaveBeenCalledTimes(1);
    expect(String((upstream.mock.calls[0] as unknown[])[0])).toMatch(/lat=21\.9429&lon=90\.0632/);
    expect(answer).toMatchObject({ place: { id: "u2433", height_m: expect.any(Number) }, district: { key: "barguna", division: "barishal" }, now: { condition: expect.any(String) }, warnings: expect.any(Array) });
    const [a, b] = summarise(met, 24).hours!;
    expect((answer.now as { temp: number }).temp).toBeCloseTo(a.temp + (b.temp - a.temp) / 3, 1);
    expect(answer).not.toHaveProperty("hours");
  });

  it("refuses a place it doesn't know, and two places at once", async () => {
    await expect(run("get_weather", { place: "u999999" })).rejects.toMatchObject({ status: 400, code: "unknown_place" });
    await expect(run("get_weather", { place: "u2433", district: "dhaka" })).rejects.toMatchObject({ status: 400 });
    expect(upstream).not.toHaveBeenCalled();
  });
});

describe("the weather box for a union", () => {
  const d = summarise(met, 24);
  const options = (query: string) => readEmbedOptions(new URLSearchParams(query)) as EmbedOptions;

  it("says which union, and shows the weather of the moment it is drawn", () => {
    const at = (ms: number) => embedHtml(d, options("place=u2433&lang=en"), ms).replace(/<style>[\s\S]*?<\/style>|<script>[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, "");
    expect(at(start)).toContain("Nishanbaria Taltali, Barguna");
    expect(at(start)).toContain(`${Math.round(d.hours![0].temp)}°`);
    expect(at(start + 13 * HOUR)).toContain(`${Math.round(d.hours![13].temp)}°`);
    expect(at(start + 30 * HOUR)).toContain("couldn't be loaded"); // never an old "now"
    expect(embedHtml(d, options("place=u2433"), start)).toContain("নিশানবাড়ীয়া <small>তালতলি, বরগুনা</small>");
  });

  it("draws a moon at night, not the sun", () => {
    const drawn = (symbol: string) => embedHtml({ now: { ...d.now, symbol }, days: [] }, options("place=u2433"), start).match(/<svg class="ni"[\s\S]*?<\/svg>/)![0];
    for (const sky of ["clearsky", "partlycloudy"]) {
      expect(drawn(`${sky}_day`)).toContain("<circle");
      expect(drawn(`${sky}_night`)).not.toContain("<circle");
    }
    expect(drawn("rain")).toContain("<path");
  });

  it("names a city area and a sadar upazila without saying the district twice", () => {
    expect(placeWhere(findPlace("c12")!, "bn")).toBe("ঢাকা মহানগর");
    expect(placeWhere(findPlace("sylhet")!, "en")).toBe("");
  });

  it("runs only its own script, which the policy allows by its hash", () => {
    const html = embedHtml(d, options("place=u2433"), start);
    const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    expect(scripts).toEqual([EMBED_SCRIPT]);
    expect(EMBED_POLICY).toContain(`script-src 'sha256-${createHash("sha256").update(scripts[0]).digest("base64")}'`);
    expect(EMBED_POLICY).not.toContain("script-src 'unsafe-inline'");
  });
});
