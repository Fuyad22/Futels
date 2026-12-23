import { describe, expect, it } from "vitest";
import { hashKey, keyFromHeaders, looksLikeKey, newApiKey, shownPart } from "@/lib/api/keys";
import { API_PLANS, resetsAt, usageDay } from "@/lib/api/plans";
import { embedHtml, readEmbedOptions } from "@/lib/climate/embed";
import { findPlace } from "@/lib/climate/unions";

describe("API keys", () => {
  it("are long, random and recognisable", () => {
    const a = newApiKey();
    const b = newApiKey();
    expect(a).not.toBe(b);
    expect(looksLikeKey(a)).toBe(true);
    expect(a).toMatch(/^ftl_live_[A-Za-z0-9]{32}$/);
    expect(shownPart(a)).toBe(`${a.slice(0, 13)}…`);
    expect(hashKey(a)).toMatch(/^[a-f0-9]{64}$/);
  });
  it("are read from either header", () => {
    expect(keyFromHeaders(new Headers({ authorization: "Bearer ftl_live_x" }))).toBe("ftl_live_x");
    expect(keyFromHeaders(new Headers({ "x-api-key": " ftl_live_y " }))).toBe("ftl_live_y");
    expect(keyFromHeaders(new Headers({ authorization: "Basic abc" }))).toBeNull();
    expect(keyFromHeaders(new Headers())).toBeNull();
  });
  it("rejects look-alikes", () => {
    expect(looksLikeKey("ftl_live_short")).toBe(false);
    expect(looksLikeKey(`ftl_test_${"a".repeat(32)}`)).toBe(false);
  });
});

describe("daily counts", () => {
  // 2026-12-18 17:59 UTC is 23:59 in Dhaka; a minute later is the next Dhaka day.
  const before = Date.UTC(2026, 11, 18, 17, 59);
  it("follow the Dhaka day", () => {
    expect(usageDay(before)).toBe("2026-12-18");
    expect(usageDay(before + 60_000)).toBe("2026-12-19");
  });
  it("reset at Dhaka midnight", () => {
    expect(resetsAt(before)).toBe(Date.UTC(2026, 11, 18, 18, 0) / 1000);
  });
  it("plans grow in step", () => {
    for (let i = 1; i < API_PLANS.length; i++) {
      expect(API_PLANS[i].daily).toBeGreaterThan(API_PLANS[i - 1].daily);
      expect(API_PLANS[i].priceBdt).toBeGreaterThan(API_PLANS[i - 1].priceBdt);
    }
  });
});

describe("weather box", () => {
  it("checks its options strictly", () => {
    expect(readEmbedOptions(new URLSearchParams(""))).toMatchObject({ place: { id: "dhaka", kind: "district" }, lang: "bn", theme: "light", days: 4 });
    expect(readEmbedOptions(new URLSearchParams("district=sylhet&lang=en&theme=dark&days=0"))).toMatchObject({ place: { id: "sylhet" }, lang: "en", theme: "dark", days: 0 });
    expect(readEmbedOptions(new URLSearchParams("place=u2433"))).toMatchObject({ place: { id: "u2433", kind: "union", district: "barguna" }, days: 4 });
    expect(typeof readEmbedOptions(new URLSearchParams("district=atlantis"))).toBe("string");
    expect(typeof readEmbedOptions(new URLSearchParams("district=u2433"))).toBe("string");
    expect(typeof readEmbedOptions(new URLSearchParams("place=u999999"))).toBe("string");
    expect(typeof readEmbedOptions(new URLSearchParams("place=u2433&district=sylhet"))).toBe("string");
    expect(typeof readEmbedOptions(new URLSearchParams("days=9"))).toBe("string");
    expect(typeof readEmbedOptions(new URLSearchParams("x=1"))).toBe("string");
  });
  it("shows Bangla digits with a ° in the system font, and credits MET Norway", () => {
    const now = Date.UTC(2026, 11, 18, 6);
    const html = embedHtml(
      {
        now: { temp: 14.4, feels: 13, humidity: 70, wind: 5, symbol: "clearsky_day" },
        days: [
          { date: "2026-12-18", max: 24, min: 12, rain: 0, wind: 6, symbol: "clearsky_day" },
          { date: "2026-12-19", max: 23, min: 11, rain: 3, wind: 8, symbol: "rain" },
        ],
      },
      { place: findPlace("sylhet")!, lang: "bn", theme: "light", days: 4 },
      now,
    );
    expect(html).toContain("সিলেট");
    expect(html).toContain('১৪<span class="d">°</span>');
    expect(html).toContain("MET Norway");
  });
  it("shows tonight's low, not a dash, once today's high has passed", () => {
    const box = (max: number | null, lang: "en" | "bn") => embedHtml(
      { now: { temp: 21, feels: 21, humidity: 70, wind: 5, symbol: "clearsky_day" }, days: [{ date: "2026-12-18", max, min: 14, rain: 0, wind: 6, symbol: "clearsky_day" }] },
      { place: findPlace("sylhet")!, lang, theme: "light", days: 4 },
      Date.UTC(2026, 11, 18, 12),
    ).replace(/<[^>]+>/g, "");
    expect(box(null, "en")).toContain("Tonight 14°");
    expect(box(null, "bn")).toContain("আজ রাতে ১৪°");
    expect(box(null, "en")).not.toContain("–");
    expect(box(24, "en")).toContain("Today 24° / 14°");
  });
  it("says so when there is no forecast", () => {
    expect(embedHtml(null, { place: findPlace("dhaka")!, lang: "en", theme: "dark", days: 2 })).toContain("couldn't be loaded");
  });
});
