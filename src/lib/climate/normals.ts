// Working with a district's climate (its 1991-2020 normals and its yearly record): the normal for a given day,
// how a forecast compares with it, and the long-term trend.

import type { DayForecast, DistrictNormals, MonthNormal } from "./types";

const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/**
 * The normal daytime high and night low for a calendar day ("2026-12-05"), read smoothly between the months:
 * each month's normal counts for its middle day, and days in between are interpolated.
 */
export function normalOn(months: MonthNormal[], date: string): { hi: number; lo: number } {
  const m = Number(date.slice(5, 7)) - 1;
  const d = Number(date.slice(8, 10));
  const mid = (DAYS[m] + 1) / 2;
  const other = d >= mid ? (m + 1) % 12 : (m + 11) % 12;
  const span = d >= mid ? DAYS[m] - mid + (DAYS[other] + 1) / 2 : mid - 1 + (DAYS[other] + 1) / 2;
  const t = Math.abs(d - mid) / span;
  const a = months[m], b = months[other];
  return { hi: a.hi + (b.hi - a.hi) * t, lo: a.lo + (b.lo - a.lo) * t };
}

/** How far the forecast's highs and lows are from normal, on average (°C, + warmer); null without any days. */
export function againstNormal(months: MonthNormal[], days: DayForecast[]): { day: number | null; night: number | null } {
  const diff = (pick: (day: DayForecast) => number | null, key: "hi" | "lo") => {
    const list = days.flatMap((day) => {
      const v = pick(day);
      return v === null ? [] : [v - normalOn(months, day.date)[key]];
    });
    return list.length ? list.reduce((s, v) => s + v, 0) / list.length : null;
  };
  return { day: diff((d) => d.max, "hi"), night: diff((d) => d.min, "lo") };
}

/** Least-squares slope of the yearly values, per 10 years. */
export function trendPerDecade(values: number[]): number {
  const n = values.length;
  const mx = (n - 1) / 2;
  const my = values.reduce((s, v) => s + v, 0) / n;
  let num = 0, den = 0;
  values.forEach((v, i) => {
    num += (i - mx) * (v - my);
    den += (i - mx) ** 2;
  });
  return (num / den) * 10;
}

/** The 1991-2020 average of the yearly values (the baseline the warming stripes are coloured against). */
export function baseline(n: DistrictNormals, years: [number, number], period: [number, number]): number {
  const list = n.temp.slice(period[0] - years[0], period[1] - years[0] + 1);
  return list.reduce((s, v) => s + v, 0) / list.length;
}
