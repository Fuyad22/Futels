"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import type { ClimateCopy } from "@/lib/climate/copy";
import { DISTRICTS, DIVISIONS, type District } from "@/lib/climate/districts";
import { ALERT_KINDS, strongestAlerts } from "@/lib/climate/alerts";
import type { AlertKind } from "@/lib/climate/levels";
import { ClimateNotify } from "@/components/climate-notify";
import { DISTRICT_PATHS, MAP, project } from "@/lib/climate/map-paths";
import { nowAt } from "@/lib/climate/now";
import { districtPlace, placeLine } from "@/lib/climate/place-names";
import type { AirData, ChosenPlace, ClimateData, ClimateNormals, DayForecast, DistrictClimate, KeptPlace, NowWeather, PlaceClimate } from "@/lib/climate/types";
import { AIR_COLOURS, airLevel } from "@/lib/climate/air";
import { normalOn } from "@/lib/climate/normals";
import { adviceOf, conditionOf, skyOf, sunElevation, type Condition } from "@/lib/climate/sky";
import { ClimateHistory } from "@/components/climate-history";
import { ClimatePlacePicker } from "@/components/climate-place-picker";
import { ClimateSky, useSkyMotion } from "@/components/climate-sky";
import { useLive, useMinute } from "@/components/use-live";
import { useMyPlace } from "@/components/use-my-place";
import type { Lang } from "@/lib/i18n-paths";
import { later } from "@/lib/later";

// Futels Climate: the forecast for the chosen union (from /api/climate/place/…) and for all 64 districts (from
// /api/climate). The top is a living sky that follows the chosen place's weather and time of day (lib/climate/sky.ts),
// with its week and the district map in front of it; below come the day's extremes, a few alerts and a searchable
// table. While the page is open it stays right by itself: "right now" moves with the clock (lib/climate/now.ts), the
// forecasts are fetched again every few minutes (components/use-live.ts), and with the visitor's permission the union
// follows their location (components/use-my-place.ts).

type Metric = "high" | "low" | "rain" | "now" | "anom" | "air";
const REFRESH = 5 * 60_000;
const AIR_REFRESH = 30 * 60_000; // new once or twice a day

// The place this browser keeps, as JSON (KeptPlace). Earlier versions of this page only kept a district's key: that
// is shown until the visitor's own place is found.
const PLACE_KEY = "futels-climate-place";
const DISTRICT_KEY = "futels-climate-district";
const untilFound = (key: string): KeptPlace | null => {
  const d = DISTRICTS.find((x) => x.key === key);
  return d ? { ...districtPlace(d), auto: true } : null;
};
const DHAKA = untilFound("dhaka")!;
const subscribeNothing = () => () => {};
function readSaved(): string {
  try {
    return localStorage.getItem(PLACE_KEY) || localStorage.getItem(DISTRICT_KEY) || "";
  } catch {
    return ""; // private mode or blocked storage: start with Dhaka
  }
}
function savedPlace(text: string): KeptPlace | null {
  if (!text.startsWith("{")) return untilFound(text);
  try {
    const p = JSON.parse(text) as KeptPlace;
    const named = (x: unknown) => typeof (x as ChosenPlace)?.bn === "string" && typeof (x as ChosenPlace)?.en === "string";
    const district = DISTRICTS.some((d) => d.key === p.district);
    const known = p.kind === "district" ? p.id === p.district : /^[upc]\d+$/.test(p.id) && ["union", "paurashava", "city"].includes(p.kind) && named(p.upazila);
    return district && known && named(p) ? p : null;
  } catch {
    return null;
  }
}
function savePlace(place: KeptPlace) {
  try {
    localStorage.setItem(PLACE_KEY, JSON.stringify(place));
  } catch {
    /* not saved; fine */
  }
}

// Colour scales. Temperatures use one fixed scale all year, so a colour always means the same heat.
const TEMP_STOPS: [number, string][] = [
  [6, "#2f5d9e"], [12, "#4f8fc9"], [17, "#87c1d9"], [21, "#b9e0cf"], [25, "#f3e3a1"], [29, "#f6bd6a"],
  [33, "#ef8a48"], [37, "#de5436"], [41, "#a82a2a"],
];
const RAIN_STOPS: [number, string][] = [[0, "#eef1f3"], [1, "#d3e6f5"], [10, "#9ac6ea"], [30, "#5799d3"], [60, "#2b66ab"], [100, "#1b3f78"]];
// "Against normal": how far the day's high is from the 1991-2020 normal for that date, blue cooler to red warmer.
const ANOM_STOPS: [number, string][] = [[-6, "#2166ac"], [-3, "#67a9cf"], [-1, "#d1e5f0"], [0, "#f5f3ee"], [1, "#fddbc7"], [3, "#ef8a62"], [6, "#b2182b"]];

function mix(a: string, b: string, t: number): string {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(",")})`;
}
function scale(stops: [number, string][], v: number): string {
  if (v <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    if (v <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], (v - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]));
  }
  return stops[stops.length - 1][1];
}

/**
 * Temperatures on the map: the colours keep their meaning (blue cold, orange hot), but when the whole country is
 * within a few degrees (most of winter) the differences are stretched around the middle so they still show.
 * The legend under the map gives the real numbers.
 */
function tempScale(values: number[]): { colour: (v: number) => string; lo: number; hi: number } {
  if (!values.length) return { colour: (v) => scale(TEMP_STOPS, v), lo: 6, hi: 41 };
  const lo = Math.min(...values), hi = Math.max(...values);
  const mid = (lo + hi) / 2;
  const stretch = Math.min(3, Math.max(1, 12 / Math.max(hi - lo, 0.1)));
  return { colour: (v) => scale(TEMP_STOPS, mid + (v - mid) * stretch), lo, hi };
}

const rain3 = (d: DistrictClimate) => d.days.slice(0, 3).reduce((sum, day) => sum + day.rain, 0);

const dayOf = (d: DistrictClimate | undefined, date: string | null) => (d && date ? d.days.find((day) => day.date === date) : undefined);

function valueOf(d: DistrictClimate | undefined, metric: Metric, date: string | null, now: NowWeather | null | undefined, normals?: ClimateNormals | null): number | null {
  if (!d) return null;
  if (metric === "now") return now?.temp ?? null;
  const day = dayOf(d, date);
  if (!day) return null;
  if (metric === "anom") {
    const n = normals?.districts[d.key];
    return n && day.max !== null ? day.max - normalOn(n.months, day.date).hi : null;
  }
  return metric === "rain" ? day.rain : metric === "high" ? day.max : day.min;
}

/** The days a metric can show: a high only while that day's afternoon is ahead, a low for each night. */
const datesFor = (d: DistrictClimate | undefined, metric: Metric) =>
  (d?.days ?? []).filter((day) => (metric === "high" || metric === "anom" ? day.max !== null : metric === "low" ? day.min !== null : true)).slice(0, 3).map((day) => day.date);

/** "2026-12-05" in Bangladesh for this moment. */
const dhakaDateOf = (ms: number) => new Date(ms + 6 * 3600_000).toISOString().slice(0, 10);

/** A forecast without the days that are over (a page left open past midnight). */
const from = (today: string, days: DayForecast[]) => (days.length && days[0].date < today ? days.filter((day) => day.date >= today) : days);

/** "রাত ২:০৭" / "2:07 am", in Bangladesh time. */
function clockText(ms: number, lang: Lang, locale: string): string {
  const local = new Date(ms + 6 * 3600_000);
  const h = local.getUTCHours(), m = local.getUTCMinutes();
  const h12 = h % 12 || 12;
  const f = (n: number, pad = false) => new Intl.NumberFormat(locale, { minimumIntegerDigits: pad ? 2 : 1, useGrouping: false }).format(n);
  if (lang === "en") return `${h12}:${f(m, true)} ${h < 12 ? "am" : "pm"}`;
  const part = h < 4 ? "রাত" : h < 6 ? "ভোর" : h < 12 ? "সকাল" : h < 15 ? "দুপুর" : h < 18 ? "বিকেল" : h < 20 ? "সন্ধ্যা" : "রাত";
  return `${part} ${f(h12)}:${f(m, true)}`;
}

/** "৫ ডিসেম্বর, রাত ২:০৭" / "5 December, 2:07 am", in Bangladesh time. */
const whenText = (iso: string, lang: Lang, locale: string) =>
  `${new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "Asia/Dhaka" }).format(new Date(iso))}, ${clockText(Date.parse(iso), lang, locale)}`;

export function ClimateDashboard({ lang, copy }: { lang: Lang; copy: ClimateCopy }) {
  const locale = lang === "bn" ? "bn-BD" : "en-GB";
  // This minute, by this device's clock: it moves "right now", and tells the sky whether it is day, dusk or night.
  const clock = useMinute();
  // Today in Bangladesh (names "Today", "Tomorrow").
  const today = clock ? dhakaDateOf(clock) : "";
  // All 64 districts, and below the chosen union: both fetched again by themselves while the page is open.
  const country = useLive<ClimateData>("/api/climate", REFRESH);
  const data = useMemo(
    () => country.data && { ...country.data, districts: country.data.districts.map((d) => ({ ...d, days: from(today, d.days) })) },
    [country.data, today],
  );
  const [metric, setMetric] = useState<Metric>("high");
  const [dateChoice, setDateChoice] = useState<string | null>(null);
  // The place chosen last time on this device (read after the page has loaded, so the built page matches).
  const savedText = useSyncExternalStore(subscribeNothing, readSaved, () => "");
  // The 64 district shapes (68 KB) are drawn in the browser, from this script: in the page's own text they made a phone wait
  // for them before it could show the weather above the map.
  const inBrowser = useSyncExternalStore(subscribeNothing, () => true, () => false);
  const saved = useMemo(() => savedPlace(savedText), [savedText]);
  const [picked, setPicked] = useState<KeptPlace | null>(null);
  const home = picked ?? saved ?? DHAKA;
  // Until a place is picked by hand, the page shows the visitor's own union, if they allow their location. The browser
  // asks once the forecast is on the screen, so it's clear what for.
  const { locating, locate, cancel } = useMyPlace(Boolean(home.auto && data), home, (found) => {
    setPicked(found);
    savePlace(found);
  });
  // Another district opened from the map or a list: only looked at, so the chosen union isn't lost.
  const [visiting, setVisiting] = useState<string | null>(null);
  const place = useMemo(() => {
    const d = visiting && DISTRICTS.find((x) => x.key === visiting);
    return d ? districtPlace(d) : home;
  }, [visiting, home]);
  const selected = place.district;
  const area = place.kind === "district" ? null : place;
  const local = useLive<PlaceClimate>(area && `/api/climate/place/${area.id}`, REFRESH);
  const [picking, setPicking] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ by: keyof ClimateCopy["columns"]; desc: boolean }>({ by: "district", desc: false });
  const stageRef = useRef<HTMLDivElement>(null);
  // A day tapped in the week: the sky and the big number show that day instead of right now.
  const [dayPick, setDayPick] = useState<string | null>(null);
  const [motion, toggleMotion] = useSkyMotion();
  // The districts' climate (1991-2020 normals and every year since 1981): a static file, loaded once.
  const [normals, setNormals] = useState<ClimateNormals | null>(null);
  useEffect(() => {
    fetch("/data/climate-normals.json")
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((json: ClimateNormals) => setNormals(json))
      .catch(() => setNormals(null)); // the weather still works; the climate parts just don't show
  }, []);
  // Air quality (the CAMS PM2.5 forecast, uploaded once or twice a day); without it the "Air" view is hidden.
  const air = useLive<AirData>("/api/climate/air", AIR_REFRESH).data;

  const failed = country.failed || local.failed;
  const retry = () => {
    if (country.failed) country.retry();
    if (local.failed) local.retry();
  };

  /** A place picked by hand: this page and the next visits start with it, until "use my location" is tapped. */
  const settle = ({ id, kind, bn, en, upazila, district }: ChosenPlace) => {
    const next = { id, kind, bn, en, upazila, district };
    cancel();
    setPicked(next);
    setVisiting(null);
    setPicking(false);
    savePlace(next);
  };
  const located = home.auto && (locating === "asking" || locating === "finding" || locating === "found" || locating === "rough");
  /** A district tapped on the map or in a list: looked at, or kept when there is no better place to go back to. */
  const choose = (key: string, scroll = false) => {
    if (home.kind === "district" && !located) settle(districtPlace(DISTRICTS.find((d) => d.key === key)!));
    else setVisiting(key === home.district ? null : key);
    if (scroll) toStage();
  };
  const toStage = () => stageRef.current?.scrollIntoView({ behavior: motion ? "smooth" : "auto", block: "start" });

  const num = useMemo(() => {
    const f0 = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
    return (n: number) => f0.format(Math.round(n));
  }, [locale]);
  const byKey = useMemo(() => new Map((data?.districts ?? []).map((d) => [d.key, d])), [data]);
  // Each district's weather at this minute.
  const nows = useMemo(() => new Map((data?.districts ?? []).map((d) => [d.key, clock ? nowAt(d, clock) : null])), [data, clock]);
  const name = (d: { bn: string; en: string }) => (lang === "bn" ? d.bn : d.en);

  // The first forecast day may be tomorrow (late in the evening), so days are named from their dates.
  const dhakaToday = today;
  const dayName = (date: string) => {
    if (date === dhakaToday) return copy.today;
    const next = new Date(Date.parse(`${dhakaToday}T00:00:00Z`) + 86400_000).toISOString().slice(0, 10);
    if (date === next) return copy.tomorrow;
    return new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
  };
  const shortDay = (date: string) =>
    date === dhakaToday ? copy.today : new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
  const sample = data?.districts[0];
  // Air-quality days from today on (an old upload simply has none left, and the view hides).
  const airDays = useMemo(() => (air && today ? air.days.filter((d) => d >= today).slice(0, 3) : []), [air, today]);
  const airOn = (key: string, date: string | null) => {
    const i = air && date ? air.days.indexOf(date) : -1;
    return i >= 0 ? air!.districts[key]?.pm25[i] ?? null : null;
  };
  const dayTabs = metric === "air" ? airDays : datesFor(sample, metric);
  const activeDate = metric === "now" ? null : dateChoice && dayTabs.includes(dateChoice) ? dateChoice : dayTabs[0] ?? null;
  // The table and the highlights use the next day that has a high, and tonight's low.
  const highDate = datesFor(sample, "high")[0] ?? null;
  const lowDate = datesFor(sample, "low")[0] ?? null;

  const temps = tempScale((data?.districts ?? []).map((d) => valueOf(d, metric, activeDate, nows.get(d.key))).filter((v): v is number => v !== null));
  const colourOf = (key: string) => {
    if (metric === "air") {
      const pm = airOn(key, activeDate);
      return pm === null ? "#e4e2de" : AIR_COLOURS[airLevel(pm)];
    }
    const v = valueOf(byKey.get(key), metric, activeDate, nows.get(key), normals);
    if (v === null) return "#e4e2de";
    return metric === "rain" ? scale(RAIN_STOPS, v) : metric === "anom" ? scale(ANOM_STOPS, v) : temps.colour(v);
  };
  const unit = metric === "rain" ? copy.unitMm : metric === "anom" ? copy.anomUnit : metric === "air" ? copy.air.unit : copy.unitC;
  const metricLabel = copy.metrics[metric];

  // The day's extremes across the country.
  const highlights = useMemo(() => {
    if (!data?.districts.length) return null;
    const list = data.districts.filter((d) => d.days.length);
    if (!list.length) return null;
    const pick = (score: (d: DistrictClimate) => number) => list.reduce((best, d) => (score(d) > score(best) ? d : best));
    const high = (d: DistrictClimate) => dayOf(d, highDate)?.max ?? -99;
    const low = (d: DistrictClimate) => dayOf(d, lowDate)?.min ?? 99;
    const hottest = pick(high);
    const coolest = pick((d) => -low(d));
    const wettest = pick(rain3);
    const windiest = pick((d) => d.days[0].wind);
    return { hottest, coolest, wettest, windiest, high, low };
  }, [data, highDate, lowDate]);

  // Alerts: Futels' levels over the next 3 days, the strongest day per district and kind.
  const alerts = useMemo(() => {
    const out: { kind: AlertKind; level: number; items: { key: string; value: number; date: string }[] }[] = [];
    if (!data) return out;
    for (const kind of ALERT_KINDS) {
      const found = new Map<number, { key: string; value: number; date: string }[]>();
      for (const d of data.districts) {
        const best = strongestAlerts(d).find((a) => a.kind === kind);
        if (best) found.set(best.level, [...(found.get(best.level) ?? []), { key: d.key, value: best.value, date: best.date }]);
      }
      for (const [level, items] of [...found.entries()].sort((a, b) => b[0] - a[0])) {
        items.sort((a, b) => (kind === "cold" ? a.value - b.value : b.value - a.value));
        out.push({ kind, level, items });
      }
    }
    return out;
  }, [data]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = DISTRICTS.filter((d) => !q || d.bn.includes(q) || d.en.toLowerCase().includes(q));
    const v = (d: District): number | string => {
      const c = byKey.get(d.key);
      switch (sort.by) {
        case "district":
          return name(d);
        case "now":
          return nows.get(d.key)?.temp ?? -99;
        case "high":
          return dayOf(c, highDate)?.max ?? -99;
        case "low":
          return dayOf(c, lowDate)?.min ?? -99;
        case "rain":
          return c ? rain3(c) : -1;
        case "wind":
          return c?.days[0]?.wind ?? -1;
      }
    };
    return [...list].sort((a, b) => {
      const x = v(a), y = v(b);
      const cmp = typeof x === "string" ? x.localeCompare(String(y), locale) : x - (y as number);
      return sort.desc ? -cmp : cmp;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, sort, byKey, nows, lang, highDate, lowDate]);

  const focusKey = hovered ?? selected;
  const focus = DISTRICTS.find((d) => d.key === focusKey)!;
  const sel = DISTRICTS.find((d) => d.key === selected)!;
  // The chosen place's own forecast: the union's, or the district town's.
  const selData = useMemo(() => {
    if (!area) return byKey.get(selected);
    return local.data ? { key: selected, now: local.data.now, hours: local.data.hours, days: from(today, local.data.days) } : undefined;
  }, [area, byKey, selected, local.data, today]);
  const waiting = !selData && !(area ? local.failed : data || country.failed);
  const now = useMemo(() => (selData && clock ? nowAt(selData, clock) : null), [selData, clock]);
  const fetchedAt = area ? local.data?.fetchedAt : data?.fetchedAt;
  // The map's label is about the chosen union, except in the views that are only known by district.
  const own = Boolean(area && selData && !hovered && metric !== "anom" && metric !== "air");
  const focusValue = own ? valueOf(selData, metric, activeDate, now)
    : metric === "air" ? airOn(focusKey, activeDate)
    : valueOf(byKey.get(focusKey), metric, activeDate, nows.get(focusKey), normals);
  const signed = (v: number) => (Math.round(v) > 0 ? "+" : Math.round(v) < 0 ? "−" : "") + num(Math.abs(v));
  const metrics: Metric[] = ["high", "low", "rain", "now", ...(normals ? (["anom"] as const) : []), ...(airDays.length ? (["air"] as const) : [])];
  // The chosen district's air today (or the first day the forecast has).
  const selAir = airDays.length ? airOn(selected, airDays[0]) : null;
  const pin = own && local.data ? local.data.place : focus;
  const [fx, fy] = project(pin.lat, pin.lon);

  // What the sky shows: the chosen day, or right now.
  const shownDay = dayPick ? dayOf(selData, dayPick) : undefined;
  const symbol = shownDay?.symbol ?? now?.symbol;
  const condition = symbol ? conditionOf(symbol) : null;
  const scene = useMemo(() => {
    const town = DISTRICTS.find((x) => x.key === selected);
    if (!selData || !town || !clock) return null;
    const day = dayPick ? dayOf(selData, dayPick) : undefined;
    const seen = now ?? selData.now; // a forecast that has run out keeps its last sky
    return day
      ? skyOf({ condition: conditionOf(day.symbol), temp: day.max, wind: day.wind, sun: day.night ? -30 : 45 })
      : skyOf({ condition: conditionOf(seen.symbol), temp: seen.temp, wind: seen.wind, sun: sunElevation(clock, town.lat, town.lon) });
  }, [selData, selected, now, dayPick, clock]);
  const first = selData?.days[0];
  const advice = !condition ? null
    : shownDay ? adviceOf({ condition, high: shownDay.max, low: shownDay.min, wind: shownDay.wind, rain: shownDay.rain })
    : now && adviceOf({ condition, high: now.temp, low: now.temp, wind: now.wind, rain: first?.date === today ? first.rain : 0 });
  const bigTemp = shownDay ? shownDay.max ?? shownDay.min : now?.temp ?? null;
  const facts: [string, string][] = !shownDay && !now ? []
    : shownDay
      ? [
          [copy.columns.low, shownDay.min === null ? "–" : `${num(shownDay.min)} ${copy.unitC}`],
          [copy.rain, `${num(shownDay.rain)} ${copy.unitMm}`],
          [copy.wind, `${num(shownDay.wind)} ${copy.unitKmh}`],
        ]
      : [
          [copy.feels, `${num(now!.feels)} ${copy.unitC}`],
          [copy.humidity, `${num(now!.humidity)}%`],
          [copy.wind, `${num(now!.wind)} ${copy.unitKmh}`],
        ];
  // In the hills, also the height the forecast is for: a valley in the same union is warmer than its hilltops.
  const height = local.data?.place.height ?? 0;

  return (
    <section className="clim" aria-busy={!data && !failed}>
      {failed && (
        <div className="clim-failed" role="alert">
          <p>{copy.failed}</p>
          <button type="button" className="pill pill-dark" onClick={retry}>{copy.retry}</button>
        </div>
      )}
      {data && data.missing.length > 0 && <p className="clim-note">{copy.partial}</p>}

      <div className={`clim-stage${motion ? "" : " is-still"}`} ref={stageRef}>
        <ClimateSky scene={scene} motion={motion} stage={stageRef} />

        {/* the chosen place, in front of its own sky */}
        <div className="clim-top">
          <div className="clim-top-bar">
            <h2 className="clim-place-name">
              <button type="button" className="clim-place" onClick={() => setPicking(true)} aria-haspopup="dialog" title={copy.place.change}>
                {/* The word joiner keeps the arrow beside the last word; a no-break space alone doesn't, next to an inline-block. */}
                {name(place)}{"\u00a0\u2060"}
                <svg className="clim-place-arrow" viewBox="0 0 24 24" role="img" aria-label={copy.place.change}><path d="M6 9.5l6 6 6-6" /></svg>
              </button>
            </h2>
            <button type="button" className="clim-motion" onClick={toggleMotion} aria-label={motion ? copy.motionOff : copy.motionOn} title={motion ? copy.motionOff : copy.motionOn}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={motion ? "M8.5 6v12M15.5 6v12" : "M8 5.5v13l10.5-6.5z"} /></svg>
            </button>
          </div>
          <div className="clim-place-row">
            <p className="clim-place-div">
              {area?.id === home.id && home.auto && (
                <svg className="clim-here" viewBox="0 0 24 24" role="img" aria-label={copy.place.here}><title>{copy.place.here}</title><path d="M20.5 3.5 3.8 10.4l7 2.8 2.8 7z" /></svg>
              )}
              {area ? placeLine(area, lang) : `${copy.districtTown} · ${DIVISIONS[sel.division][lang]}`}
              {area && height >= 150 && <span className="clim-place-height">{copy.height.replace("{n}", num(height))}</span>}
            </p>
            {visiting ? (
              <button type="button" className="clim-pick" onClick={() => setVisiting(null)}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 6l-6 6 6 6M4.5 12H20" /></svg>
                {copy.place.back.replace("{name}", name(home))}
              </button>
            ) : home.kind === "district" && clock > 0 ? (
              <>
                {(locating === "asking" || locating === "finding") && <p className="clim-finding" role="status">{copy.place[locating]}</p>}
                {locating !== "finding" && (
                  <button type="button" className="clim-pick" onClick={() => setPicking(true)}>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.3" /></svg>
                    {copy.place.choose}
                  </button>
                )}
              </>
            ) : null}
          </div>

          <div className="clim-top-main">
            {condition && bigTemp !== null ? (
              // The key replays the small entrance when the place or the day changes.
              <div className="clim-now" key={`${place.id}${shownDay?.date ?? ""}`}>
                <p className="clim-now-line">
                  <span className="clim-now-temp">{num(bigTemp)}°</span>
                  <span className="clim-now-text">
                    <span className="clim-now-when">{shownDay ? dayName(shownDay.date) : `${copy.metrics.now} · ${clockText(clock, lang, locale)}`}</span>
                    <span className="clim-now-cond">
                      <WeatherIcon condition={condition} night={scene?.phase === "night"} />
                      {copy.conditions[condition]}
                    </span>
                  </span>
                </p>
                {advice && <p className="clim-advice">{copy.advice[advice]}</p>}
                {shownDay && (
                  <button type="button" className="clim-back" onClick={() => setDayPick(null)}>{copy.backToNow}</button>
                )}
              </div>
            ) : (
              <div className={`clim-now${waiting ? " is-waiting" : ""}`}>
                <p className="clim-advice">{waiting ? copy.loading : selData ? copy.stale : copy.noData}</p>
              </div>
            )}
            <dl className="clim-facts">
              {(facts.length ? facts : ([[copy.feels, "–"], [copy.humidity, "–"], [copy.wind, "–"]] as [string, string][])).map(([label, value]) => (
                <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
              ))}
            </dl>
          </div>
        </div>

        <div className="clim-main">
          {/* the chosen place's week: tap a day to see its sky (today in the afternoon has no high left, so it shows right now) */}
          <div className="clim-detail" data-ledge>
            <h3 className="clim-panel-title">{name(place)} · {copy.next7}</h3>
            {(selData || waiting) && <p className="clim-panel-hint">{copy.tapDay}</p>}
            {selData ? (
              <ol className="clim-week">
                {selData.days.map((day) => (
                  <WeekRow key={day.date} day={day} label={shortDay(day.date)} copy={copy} num={num} on={shownDay?.date === day.date} onPick={() => setDayPick(shownDay?.date === day.date || (day.date === today && day.max === null) ? null : day.date)} />
                ))}
              </ol>
            ) : !waiting ? (
              <p className="clim-detail-empty">{copy.noData}</p>
            ) : (
              <div className="clim-week-wait" aria-hidden="true">{Array.from({ length: 8 }, (_, i) => <span key={i} />)}</div>
            )}
              {selAir !== null && (
                <div className={`clim-air level-${airLevel(selAir)}`}>
                  <span className="clim-air-dot" style={{ background: AIR_COLOURS[airLevel(selAir)] }} aria-hidden="true" />
                  <div>
                    <p className="clim-air-head">
                      {copy.air.title}{area && ` (${copy.place.district.replace("{name}", name(sel))})`} · {dayName(airDays[0])}: <strong>{copy.air.levels[airLevel(selAir)]}</strong>
                    </p>
                    <p className="clim-air-value">{copy.air.line.replace("{value}", num(selAir))}</p>
                    <p className="clim-air-advice">{copy.air.advice[airLevel(selAir)]}</p>
                  </div>
                </div>
              )}
          </div>

          {/* the map */}
          <div className="clim-map-card" data-ledge>
          <div className="clim-bar">
            <div className="clim-seg" role="tablist" aria-label={copy.metrics.high}>
              {metrics.map((m) => (
                <button key={m} type="button" role="tab" aria-selected={metric === m} className={metric === m ? "is-on" : ""} onClick={() => setMetric(m)}>
                  {copy.metrics[m]}
                </button>
              ))}
            </div>
            {metric !== "now" && dayTabs.length > 0 && (
              <div className="clim-seg clim-seg-days" role="tablist">
                {dayTabs.map((date) => (
                  <button key={date} type="button" role="tab" aria-selected={activeDate === date} className={activeDate === date ? "is-on" : ""} onClick={() => setDateChoice(date)}>
                    {dayName(date)}
                  </button>
                ))}
              </div>
            )}
          </div>
            <div className="clim-map-box">
            <svg
              className={data ? "clim-map" : "clim-map is-loading"}
              viewBox={`-6 -6 ${MAP.w + 12} ${MAP.h + 12}`}
              role="img"
              aria-label={copy.mapLabel.replace("{metric}", metricLabel)}
              onMouseLeave={() => setHovered(null)}
            >
              {inBrowser && DISTRICTS.map((d) => (
                <path
                  key={d.key}
                  d={DISTRICT_PATHS[d.key]}
                  fill={data ? colourOf(d.key) : "#ebe9e5"}
                  className={d.key === selected ? "is-selected" : d.key === hovered ? "is-hover" : undefined}
                  onMouseEnter={() => setHovered(d.key)}
                  onClick={() => choose(d.key)}
                >
                  <title>{name(d)}</title>
                </path>
              ))}
              {/* the selected district's outline again, on top, so its border isn't hidden by its neighbours */}
              {inBrowser && <path d={DISTRICT_PATHS[selected]} className="clim-map-outline" />}
              {/* right now: each division town's weather, as small pictures on the map */}
              {data && metric === "now" && DISTRICTS.filter((d) => d.key === d.division && d.key !== focusKey).map((d) => {
                const c = nows.get(d.key);
                if (!c) return null;
                const [x, y] = project(d.lat, d.lon);
                return (
                  <g key={d.key} className="clim-map-town" transform={`translate(${x} ${y})`}>
                    <circle r="25" />
                    <g transform="translate(-18 -18) scale(1.4)"><WeatherIcon condition={conditionOf(c.symbol)} night={c.symbol.endsWith("_night")} /></g>
                  </g>
                );
              })}
              {data && (
                <g className="clim-pin" transform={`translate(${fx} ${fy})`}>
                  <circle r="5" />
                </g>
              )}
            </svg>
            {data && (
              <div className="clim-tip" style={{ "--xf": (fx + 6) / (MAP.w + 12), "--yf": (fy + 6) / (MAP.h + 12) } as CSSProperties} aria-live="polite">
                <strong>{name(own ? place : focus)}</strong>
                <span>
                  {focusValue === null
                    ? copy.noData
                    : metric === "anom"
                      ? `${signed(focusValue)} ${unit}`
                      : metric === "air"
                        ? `${num(focusValue)} ${unit} · ${copy.air.levels[airLevel(focusValue)]}`
                        : `${num(focusValue)} ${unit}`}
                </span>
              </div>
            )}
            </div>
            <Legend metric={metric} unit={unit} num={num} temps={data ? temps : null} normalWord={copy.anomNormal} airLevels={copy.air.levels} />
            {metric === "air" && <p className="clim-air-note">{copy.air.note}</p>}
            <button type="button" className="clim-up" onClick={toStage}>↑ {copy.seeWeather.replace("{name}", name(place))}</button>
          </div>
        </div>

        <p className="clim-updated">{fetchedAt ? <>{copy.live} {copy.updated}: {whenText(fetchedAt, lang, locale)}</> : null}</p>
      </div>

      {/* the chosen district's climate: its normal year and its long-term record */}
      {normals && byKey.has(selected) && today && (
        <ClimateHistory
          lang={lang}
          copy={copy}
          place={name(sel)}
          normals={normals}
          districtKey={selected}
          days={byKey.get(selected)!.days}
          thisMonth={Number(today.slice(5, 7)) - 1}
        />
      )}

      {/* the day's extremes */}
      {highlights && (
        <div className="clim-high">
          <h2 className="clim-h2">{copy.highlights}</h2>
          <div className="clim-high-grid">
            <Highlight label={`${copy.hottest} · ${highDate ? dayName(highDate) : ""}`} d={highlights.hottest} value={`${num(highlights.high(highlights.hottest))} ${copy.unitC}`} tone="hot" name={name} onPick={choose} />
            <Highlight label={`${copy.coolest} · ${lowDate ? dayName(lowDate) : ""}`} d={highlights.coolest} value={`${num(highlights.low(highlights.coolest))} ${copy.unitC}`} tone="cold" name={name} onPick={choose} />
            {rain3(highlights.wettest) >= 0.5 ? (
              <Highlight label={copy.wettest} d={highlights.wettest} value={`${num(rain3(highlights.wettest))} ${copy.unitMm}`} tone="rain" name={name} onPick={choose} />
            ) : (
              <div className="clim-high-card tone-rain">
                <p className="clim-high-label">{copy.wettest}</p>
                <p className="clim-high-value">{copy.dryEverywhere}</p>
              </div>
            )}
            <Highlight label={copy.windiest} d={highlights.windiest} value={`${num(highlights.windiest.days[0].wind)} ${copy.unitKmh}`} tone="wind" name={name} onPick={choose} />
          </div>
        </div>
      )}

      {/* alerts */}
      {data && (
        <div className="clim-alerts">
          <h2 className="clim-h2">{copy.alertsTitle}</h2>
          {alerts.length === 0 ? (
            <p className="clim-alerts-none">{copy.alertsNone}</p>
          ) : (
            <ul className="clim-alert-list">
              {alerts.map((a) => (
                <li key={`${a.kind}${a.level}`} className={`clim-alert kind-${a.kind} level-${a.level}`}>
                  <span className="clim-alert-tag">{copy.alertKinds[a.kind][a.level - 1]}</span>
                  <span className="clim-alert-places">
                    {a.items.slice(0, 8).map((item, i) => {
                      const d = DISTRICTS.find((x) => x.key === item.key)!;
                      const unitOf = a.kind === "rain" ? copy.unitMm : a.kind === "wind" ? copy.unitKmh : copy.unitC;
                      return (
                        <span key={item.key}>
                          {i > 0 && ", "}
                          <button type="button" className="clim-link" onClick={() => choose(item.key, true)}>{name(d)}</button>{" "}
                          <span className="clim-alert-val">({num(item.value)} {unitOf}, {shortDay(item.date)})</span>
                        </span>
                      );
                    })}
                    {a.items.length > 8 && <> {copy.alertMore.replace("{count}", num(a.items.length - 8))}</>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* warnings as push notifications, for one district */}
      {data && <ClimateNotify lang={lang} copy={copy} district={selected} />}

      {/* every district */}
      <div className="clim-table-wrap" {...later(730, 660)}>
        <div className="clim-table-head">
          <h2 className="clim-h2">{copy.tableTitle}</h2>
          <input
            className="clim-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={copy.search}
            aria-label={copy.search}
          />
        </div>
        <div className="clim-table-scroll">
          <table className="clim-table">
            <thead>
              <tr>
                {(Object.keys(copy.columns) as (keyof ClimateCopy["columns"])[]).map((col) => (
                  <th key={col} scope="col" aria-sort={sort.by === col ? (sort.desc ? "descending" : "ascending") : undefined}>
                    <button type="button" onClick={() => setSort((s) => ({ by: col, desc: s.by === col ? !s.desc : col !== "district" }))}>
                      {copy.columns[col]}
                      {col === "high" && highDate ? <span className="clim-th-day"> · {dayName(highDate)}</span> : null}
                      {col === "low" && lowDate ? <span className="clim-th-day"> · {dayName(lowDate)}</span> : null}
                      <span className="clim-sort" aria-hidden="true">{sort.by === col ? (sort.desc ? "↓" : "↑") : ""}</span>
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((d) => {
                const c = byKey.get(d.key);
                return (
                  <tr key={d.key} className={d.key === selected ? "is-selected" : undefined}>
                    <th scope="row">
                      <button type="button" className="clim-link" onClick={() => choose(d.key, true)} aria-label={copy.showOnMap.replace("{name}", name(d))}>
                        {name(d)}
                      </button>
                      <span className="clim-row-div">{DIVISIONS[d.division][lang].replace(/ বিভাগ| Division/, "")}</span>
                    </th>
                    <td>{nows.get(d.key) ? <>{num(nows.get(d.key)!.temp)}°</> : "–"}</td>
                    <td>{dayOf(c, highDate)?.max != null ? <>{num(dayOf(c, highDate)!.max!)}°</> : "–"}</td>
                    <td>{dayOf(c, lowDate)?.min != null ? <>{num(dayOf(c, lowDate)!.min!)}°</> : "–"}</td>
                    <td>{c && rain3(c) >= 0.5 ? `${num(rain3(c))} ${copy.unitMm}` : "–"}</td>
                    <td>{c?.days[0] ? `${num(c.days[0].wind)} ${copy.unitKmh}` : "–"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {rows.length === 0 && <p className="clim-note">{copy.searchNone}</p>}
        </div>
      </div>

      {picking && (
        <ClimatePlacePicker
          lang={lang}
          copy={copy}
          start={picked || saved ? home.district : null}
          locating={locating}
          following={Boolean(home.auto) && locating === "found"}
          onLocate={async () => {
            const found = await locate();
            if (found) setVisiting(null);
            return found;
          }}
          onPick={settle}
          onClose={() => setPicking(false)}
        />
      )}
    </section>
  );
}

function Legend({ metric, unit, num, temps, normalWord, airLevels }: {
  metric: Metric; unit: string; num: (n: number) => string; temps: { colour: (v: number) => string; lo: number; hi: number } | null; normalWord: string; airLevels: string[];
}) {
  if (metric === "air") {
    // The six levels as equal steps, each with its own colour (the US EPA's PM2.5 levels).
    const gradient = `linear-gradient(90deg, ${AIR_COLOURS.map((c, i) => `${c} ${(i / 6) * 100}% ${((i + 1) / 6) * 100}%`).join(", ")})`;
    return (
      <div className="clim-legend" aria-hidden="true">
        <span className="clim-legend-bar" style={{ background: gradient }} />
        <span className="clim-legend-ticks">
          <span>{airLevels[0]}</span>
          <span>{airLevels[3]}</span>
          <span>{airLevels[5]}</span>
        </span>
      </div>
    );
  }
  if (metric === "anom") {
    const gradient = `linear-gradient(90deg, ${ANOM_STOPS.map(([v, c]) => `${c} ${((v + 6) / 12) * 100}%`).join(", ")})`;
    return (
      <div className="clim-legend" aria-hidden="true">
        <span className="clim-legend-bar" style={{ background: gradient }} />
        <span className="clim-legend-ticks">
          <span>−{num(6)} °C</span>
          <span>{normalWord}</span>
          <span>+{num(6)} °C</span>
        </span>
      </div>
    );
  }
  if (metric === "rain" || !temps) {
    const gradient = `linear-gradient(90deg, ${RAIN_STOPS.map(([, c], i) => `${c} ${(i / (RAIN_STOPS.length - 1)) * 100}%`).join(", ")})`;
    return (
      <div className="clim-legend" aria-hidden="true">
        <span className="clim-legend-bar" style={{ background: metric === "rain" ? gradient : "#ebe9e5" }} />
        <span className="clim-legend-ticks">
          {metric === "rain" ? [0, 10, 30, 60, 100].map((t) => <span key={t}>{num(t)}{t === 100 ? "+" : ""} {t === 0 ? unit : ""}</span>) : null}
        </span>
      </div>
    );
  }
  // Today's real range, coldest to hottest district, in the map's own colours.
  const steps = 6;
  const values = Array.from({ length: steps + 1 }, (_, i) => temps.lo + ((temps.hi - temps.lo) * i) / steps);
  const gradient = `linear-gradient(90deg, ${values.map((v, i) => `${temps.colour(v)} ${(i / steps) * 100}%`).join(", ")})`;
  return (
    <div className="clim-legend" aria-hidden="true">
      <span className="clim-legend-bar" style={{ background: gradient }} />
      <span className="clim-legend-ticks">
        <span>{num(temps.lo)} {unit}</span>
        <span>{num((temps.lo + temps.hi) / 2)} {unit}</span>
        <span>{num(temps.hi)} {unit}</span>
      </span>
    </div>
  );
}

function WeekRow({ day, label, copy, num, on, onPick }: {
  day: DayForecast; label: string; copy: ClimateCopy; num: (n: number) => string; on: boolean; onPick: () => void;
}) {
  const condition = conditionOf(day.symbol);
  // The bar spans the night's low to the day's high on a 6–41 °C track, like a phone's weather app.
  const pos = (v: number) => Math.max(0, Math.min(100, ((v - 6) / 35) * 100));
  const lo = day.min ?? day.max, hi = day.max ?? day.min;
  return (
    <li>
      <button type="button" className={on ? "clim-day is-on" : "clim-day"} aria-pressed={on} onClick={onPick}>
        <span className="clim-day-name">{label}</span>
        <WeatherIcon condition={condition} label={copy.conditions[condition]} night={day.night} />
        <span className="clim-day-rain">{day.rain >= 0.5 ? `${num(day.rain)} ${copy.unitMm}` : ""}</span>
        <span className="clim-day-min">{day.min !== null ? `${num(day.min)}°` : "–"}</span>
        <span className="clim-day-track" aria-hidden="true">
          {lo !== null && hi !== null && (
            <span
              className="clim-day-range"
              style={{ left: `${pos(Math.min(lo, hi))}%`, width: `${Math.max(4, pos(Math.max(lo, hi)) - pos(Math.min(lo, hi)))}%`, background: `linear-gradient(90deg, ${scale(TEMP_STOPS, Math.min(lo, hi))}, ${scale(TEMP_STOPS, Math.max(lo, hi))})` }}
            />
          )}
        </span>
        <span className="clim-day-max">{day.max !== null ? `${num(day.max)}°` : "–"}</span>
      </button>
    </li>
  );
}

function Highlight({ label, d, value, tone, name, onPick }: {
  label: string; d: DistrictClimate; value: string; tone: string; name: (d: District) => string; onPick: (key: string, scroll?: boolean) => void;
}) {
  const district = DISTRICTS.find((x) => x.key === d.key)!;
  return (
    <button type="button" className={`clim-high-card tone-${tone}`} onClick={() => onPick(d.key, true)}>
      <span className="clim-high-label">{label}</span>
      <span className="clim-high-value">{value}</span>
      <span className="clim-high-place">{name(district)}</span>
    </button>
  );
}

/** Small weather pictures, drawn with strokes on a 24×24 grid; the CSS moves their parts. Without a label the words are next to it. */
function WeatherIcon({ condition, label, night }: { condition: Condition; label?: string; night?: boolean }) {
  const sun = night ? <path className="wi-moon" d="M15.5 4.5a7.5 7.5 0 1 0 4 12.6A6.2 6.2 0 0 1 15.5 4.5Z" /> : <><circle cx="12" cy="12" r="4.2" className="wi-sun" /><path className="wi-sun wi-rays" d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" /></>;
  const cloud = (y = 0) => <path className="wi-cloud" transform={`translate(0 ${y})`} d="M7.5 18h9.2a3.8 3.8 0 0 0 .3-7.6 5.2 5.2 0 0 0-9.9 1.4A3.1 3.1 0 0 0 7.5 18Z" />;
  const drops = (n: number) => <path className="wi-rain" d={n === 1 ? "M12 19.5l-.8 2" : n === 2 ? "M10 19.5l-.8 2M14.5 19.5l-.8 2" : "M8.5 19.5l-.8 2M12.2 19.5l-.8 2M15.9 19.5l-.8 2"} />;
  let body;
  switch (condition) {
    case "clear":
      body = sun;
      break;
    case "partly":
      body = <><g transform="translate(-3.5 -3.5) scale(.75)">{sun}</g>{cloud(1.5)}</>;
      break;
    case "cloudy":
      body = cloud(0);
      break;
    case "fog":
      body = <path className="wi-cloud" d="M4 9h16M6 13h12M4 17h16" />;
      break;
    case "lightrain":
      body = <>{cloud(-2.5)}{drops(1)}</>;
      break;
    case "rain":
      body = <>{cloud(-2.5)}{drops(2)}</>;
      break;
    case "heavyrain":
      body = <>{cloud(-2.5)}{drops(3)}</>;
      break;
    case "thunder":
      body = <>{cloud(-2.5)}<path className="wi-bolt" d="M12.8 15.5l-2.3 3.4h2.4l-1.4 3" /></>;
      break;
  }
  return (
    <svg className="wi" width="26" height="26" viewBox="0 0 24 24" {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
      {label && <title>{label}</title>}
      {body}
    </svg>
  );
}
