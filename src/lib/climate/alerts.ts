// Which of Futels' warning levels (levels.ts) a district reaches in the next few days, and the words for a
// warning notification. Shared by the dashboard's "worth knowing" box and the daily push notifications.

import { DISTRICTS } from "./districts";
import { airLevel } from "./air";
import { levelOf, type AlertKind } from "./levels";
import type { AirData, DistrictClimate } from "./types";

export const ALERT_KINDS: AlertKind[] = ["heat", "cold", "rain", "wind"];

/** Weather kinds, plus "air": the day's average PM2.5 at the US EPA's "very unhealthy" (level 1) or "hazardous" (2). */
export type WarningKind = AlertKind | "air";

export type DistrictAlert = { kind: WarningKind; level: number; value: number; date: string };

/** For each kind, the strongest day in the next `days` days that reaches a level (none if no day does). */
export function strongestAlerts(district: Pick<DistrictClimate, "days">, days = 3): DistrictAlert[] {
  const out: DistrictAlert[] = [];
  for (const kind of ALERT_KINDS) {
    let best: DistrictAlert | null = null;
    for (const day of district.days.slice(0, days)) {
      const value = kind === "heat" ? day.max : kind === "cold" ? day.min : kind === "rain" ? day.rain : day.wind;
      if (value === null) continue;
      const level = levelOf(kind, value);
      if (level && (!best || level > best.level)) best = { kind, level, value, date: day.date };
    }
    if (best) out.push(best);
  }
  return out;
}

/**
 * The air warning for a district: the worst day from `today` on (the next `days` days) whose average PM2.5 is
 * "very unhealthy" or worse. "Unhealthy" is left out: in winter most of the country is there most days.
 */
export function airAlert(air: AirData | null, districtKey: string, today: string, days = 3): DistrictAlert | null {
  const pm = air?.districts[districtKey]?.pm25;
  if (!air || !pm) return null;
  const upcoming = air.days.map((date, i) => ({ date, value: pm[i] })).filter((d) => d.date >= today).slice(0, days);
  let best: DistrictAlert | null = null;
  for (const { date, value } of upcoming) {
    const level = airLevel(value) - 3; // 4 very unhealthy → 1, 5 hazardous → 2
    if (level > 0 && (!best || level > best.level)) best = { kind: "air", level, value, date };
  }
  return best;
}

/** How a warning is remembered once sent: the same kind on the same day is only sent again if it gets stronger. */
export const alertId = (a: Pick<DistrictAlert, "kind" | "date" | "level">) => `${a.kind}:${a.date}:${a.level}`;

export function isNewAlert(a: DistrictAlert, sent: readonly string[]): boolean {
  const prefix = `${a.kind}:${a.date}:`;
  return !sent.some((id) => id.startsWith(prefix) && Number(id.slice(prefix.length)) >= a.level);
}

type Lang = "en" | "bn";

const WORDS = {
  en: {
    kinds: {
      heat: ["Hot", "Very hot", "Severe heat", "Extreme heat"],
      cold: ["Cold night", "Very cold night", "Severe cold"],
      rain: ["Heavy rain", "Very heavy rain"],
      wind: ["Strong wind", "Very strong wind"],
      air: ["Very unhealthy air", "Hazardous air"],
    },
    value: {
      heat: (v: string) => `high of ${v} °C`,
      cold: (v: string) => `low of ${v} °C at night`,
      rain: (v: string) => `${v} mm of rain`,
      wind: (v: string) => `wind up to ${v} km/h`,
      air: (v: string) => `PM2.5 ${v} µg/m³ over the day; stay indoors if you can, wear an N95 mask outside`,
    },
    today: "Today",
    tomorrow: "Tomorrow",
    title: (place: string) => `${place}: weather warning`,
    airTitle: (place: string) => `${place}: air quality warning`,
    welcomeTitle: "Notifications are on",
    welcomeBody: (place: string) =>
      `We'll tell you when ${place} is forecast to have strong heat, a cold night, heavy rain, strong wind or very unhealthy air.`,
  },
  bn: {
    kinds: {
      heat: ["গরম", "খুব গরম", "তীব্র গরম", "অতি তীব্র গরম"],
      cold: ["ঠান্ডা রাত", "খুব ঠান্ডা রাত", "তীব্র শীত"],
      rain: ["ভারী বৃষ্টি", "খুব ভারী বৃষ্টি"],
      wind: ["জোরে বাতাস", "খুব জোরে বাতাস"],
      air: ["খুব অস্বাস্থ্যকর বাতাস", "বিপজ্জনক বাতাস"],
    },
    value: {
      heat: (v: string) => `সর্বোচ্চ ${v} °C`,
      cold: (v: string) => `রাতে সর্বনিম্ন ${v} °C`,
      rain: (v: string) => `${v} মিমি বৃষ্টি`,
      wind: (v: string) => `বাতাস ${v} কিমি/ঘণ্টা পর্যন্ত`,
      air: (v: string) => `সারা দিনের গড় PM2.5 ${v} µg/m³; পারলে ঘরে থাকুন, বাইরে গেলে N95 মাস্ক পরুন`,
    },
    today: "আজ",
    tomorrow: "আগামীকাল",
    title: (place: string) => `${place}: আবহাওয়ার সতর্কতা`,
    airTitle: (place: string) => `${place}: বাতাসের মান নিয়ে সতর্কতা`,
    welcomeTitle: "নোটিফিকেশন চালু হলো",
    welcomeBody: (place: string) =>
      `${place} জেলায় তীব্র গরম, ঠান্ডা রাত, ভারী বৃষ্টি, জোরে বাতাস বা খুব অস্বাস্থ্যকর বাতাসের পূর্বাভাস থাকলে আমরা জানিয়ে দেবো।`,
  },
};

const placeName = (key: string, lang: Lang) => {
  const d = DISTRICTS.find((x) => x.key === key);
  return d ? d[lang] : key;
};

/** "2026-12-05" for the given moment, in Bangladesh time. */
export const dhakaDate = (at: number) => new Date(at + 6 * 3600_000).toISOString().slice(0, 10);

function dayName(date: string, lang: Lang, now: number): string {
  const today = dhakaDate(now);
  const tomorrow = dhakaDate(now + 24 * 3600_000);
  const weekday = new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-GB", { weekday: "long", timeZone: "UTC" }).format(
    new Date(`${date}T12:00:00Z`),
  );
  if (date === today) return `${WORDS[lang].today} (${weekday})`;
  if (date === tomorrow) return `${WORDS[lang].tomorrow} (${weekday})`;
  return weekday;
}

/** The notification for a district's new warnings, soonest day first. */
export function warningMessage(districtKey: string, alerts: DistrictAlert[], lang: Lang, now = Date.now()) {
  const w = WORDS[lang];
  const num = new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-GB", { maximumFractionDigits: 0 });
  const lines = [...alerts]
    .sort((a, b) => (a.date === b.date ? b.level - a.level : a.date < b.date ? -1 : 1))
    .map((a) => `${dayName(a.date, lang, now)}: ${w.kinds[a.kind][a.level - 1]}, ${w.value[a.kind](num.format(a.value))}`);
  const sep = lang === "bn" ? "। " : ". ";
  const title = alerts.every((a) => a.kind === "air") ? w.airTitle : w.title;
  return { title: title(placeName(districtKey, lang)), body: lines.join(sep) + (lang === "bn" ? "।" : ".") };
}

export function welcomeMessage(districtKey: string, lang: Lang) {
  const w = WORDS[lang];
  return { title: w.welcomeTitle, body: w.welcomeBody(placeName(districtKey, lang)) };
}
