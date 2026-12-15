import { describe, expect, it } from "vitest";
import { DISTRICTS } from "@/lib/climate/districts";
import { levelOf } from "@/lib/climate/levels";
import { DISTRICT_PATHS } from "@/lib/climate/map-paths";
import { summarise } from "@/lib/climate/met";
// A real MET Norway forecast for Dhaka (Data from MET Norway, CC BY 4.0), fetched at 1 am Dhaka time on 5 December 2026.
import dhaka from "./fixtures/met-dhaka.json";

// A small MET Norway forecast: hourly steps first, then 6-hourly ones, like the real one.
function forecast() {
  const steps = [];
  const start = Date.parse("2026-12-04T18:00:00Z"); // midnight in Dhaka (UTC+6), 5 December
  for (let h = 0; h < 30; h++) {
    const t = start + h * 3600_000;
    steps.push({
      time: new Date(t).toISOString(),
      data: {
        instant: { details: { air_temperature: 15 + h / 2, apparent_air_temperature: 14, relative_humidity: 80, wind_speed: 2 } },
        next_1_hours: { summary: { symbol_code: h === 0 ? "clearsky_night" : "lightrain" }, details: { precipitation_amount: 1 } },
        next_6_hours: { summary: { symbol_code: "rain" }, details: { precipitation_amount: 6, air_temperature_max: 30, air_temperature_min: 12 } },
      },
    });
  }
  for (let h = 30; h < 30 + 6 * 8; h += 6) {
    steps.push({
      time: new Date(start + h * 3600_000).toISOString(),
      data: {
        instant: { details: { air_temperature: 20, wind_speed: 4 } },
        next_6_hours: { summary: { symbol_code: "cloudy" }, details: { precipitation_amount: 3, air_temperature_max: 25, air_temperature_min: 18 } },
      },
    });
  }
  return { properties: { meta: { updated_at: "2026-12-04T17:00:00Z" }, timeseries: steps } };
}

describe("Futels Climate", () => {
  it("has the map outline of every district", () => {
    expect(DISTRICTS).toHaveLength(64);
    for (const d of DISTRICTS) expect(DISTRICT_PATHS[d.key], d.key).toMatch(/^M[\d.]+ [\d.]+L/);
  });

  it("groups the forecast by Bangladesh calendar day and counts rain once", () => {
    const { now, days } = summarise(forecast() as Parameters<typeof summarise>[0]);
    expect(now).toMatchObject({ temp: 15, feels: 14, humidity: 80, wind: 7, symbol: "clearsky_night" });
    expect(days[0].date).toBe("2026-12-05");
    // 24 hourly steps on the 5th, 1 mm each: the overlapping 6-hour totals are not added on top.
    expect(days[0].rain).toBe(24);
    // The 6-hour maxima and minima count too, not only the hourly readings.
    expect(days[0].max).toBe(30);
    expect(days[0].min).toBe(12);
    expect(days.length).toBeLessThanOrEqual(7);
    for (let i = 1; i < days.length; i++) expect(days[i].date > days[i - 1].date).toBe(true);
  });

  it("keeps 'today's high' and 'tonight's low' honest at any hour", () => {
    type Met = Parameters<typeof summarise>[0];
    const full = summarise(dhaka as Met);
    const from = (utc: string) => {
      const steps = (dhaka as Met).properties.timeseries;
      return summarise({ properties: { ...(dhaka as Met).properties, timeseries: steps.slice(steps.findIndex((s) => s.time === utc)) } });
    };
    expect(full.days[0].date).toBe("2026-12-05");
    expect(full.days[0].max).not.toBeNull();
    // 10 am: the afternoon is still ahead, so the day's high is the same as seen at 1 am.
    expect(from("2026-12-05T04:00:00Z").days[0]).toMatchObject({ date: "2026-12-05", max: full.days[0].max, min: full.days[0].min });
    // 4 pm and 8 pm: no "high" for today any more (it would only be the evening); tonight's low is unchanged.
    for (const utc of ["2026-12-05T10:00:00Z", "2026-12-05T14:00:00Z"]) {
      const day = from(utc).days[0];
      expect(day.date).toBe("2026-12-05");
      expect(day.max).toBeNull();
      expect(day.min).toBe(full.days[0].min);
    }
  });

  it("shows today's daytime weather until 6 pm, then the night", () => {
    type Met = Parameters<typeof summarise>[0];
    const steps = (dhaka as Met).properties.timeseries;
    const from = (utc: string) => summarise({ properties: { ...(dhaka as Met).properties, timeseries: steps.slice(steps.findIndex((s) => s.time === utc)) } }).days[0];
    // 2 pm and 4 pm: still the day's weather, not tonight's clear sky with a moon.
    expect(from("2026-12-05T08:00:00Z")).toMatchObject({ date: "2026-12-05", symbol: "fair_day" });
    expect(from("2026-12-05T08:00:00Z").night).toBeUndefined();
    expect(from("2026-12-05T10:00:00Z")).toMatchObject({ date: "2026-12-05", symbol: "fair_day" });
    expect(from("2026-12-05T10:00:00Z").night).toBeUndefined();
    // 8 pm: tonight.
    expect(from("2026-12-05T14:00:00Z")).toMatchObject({ date: "2026-12-05", symbol: "clearsky_night", night: true });
  });

  it("flags days at Futels' levels", () => {
    expect(levelOf("heat", 35.9)).toBe(0);
    expect(levelOf("heat", 36)).toBe(1);
    expect(levelOf("heat", 42.5)).toBe(4);
    expect(levelOf("cold", 10)).toBe(1);
    expect(levelOf("cold", 5)).toBe(3);
    expect(levelOf("rain", 120)).toBe(2);
    expect(levelOf("wind", 39)).toBe(0);
  });
});
