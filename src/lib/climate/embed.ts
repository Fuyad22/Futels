import { DISTRICTS } from "./districts";
import { CLIMATE_COPY } from "./copy";
import { EMBED_SCRIPT } from "./embed-policy";
import { nowAt } from "./now";
import { placeWhere } from "./place-names";
import { conditionOf, type Condition } from "./sky";
import type { ClimatePlace, DistrictClimate } from "./types";
import { findPlace } from "./unions";

// The Futels Climate weather box that any website can put on its pages (app/embed/climate):
//   <iframe src="https://www.futels.com/embed/climate?place=u2433&lang=bn" …></iframe>
// for a union, paurashava or city area (`place`, its id), or a district's town (`district`, its key). People make their
// code on the Developers page (components/embed-builder.tsx). One small HTML page with its own CSS, built on the server
// from the same forecasts as the dashboard, and one small script that keeps it fresh (embed-policy.ts).
// The code people paste gives it 232px of height (150px with days=0), so the box must stay under that.
// Bangla is set in Tiro Bangla; its "°" is a full circle that reads like "০", so every ° is drawn in the system font.

export type EmbedOptions = { place: ClimatePlace; lang: "en" | "bn"; theme: "light" | "dark"; days: number };

export function readEmbedOptions(params: URLSearchParams): EmbedOptions | string {
  const allowed = new Set(["place", "district", "lang", "theme", "days"]);
  for (const name of params.keys()) if (!allowed.has(name)) return `Unknown option '${name}'. Options: place, district, lang, theme, days.`;
  const id = params.get("place"), key = (params.get("district") ?? "dhaka").toLowerCase();
  if (id !== null && params.has("district")) return "Give place or district, not both.";
  if (id === null && !DISTRICTS.some((d) => d.key === key)) return `No district '${key}'. Use a key like dhaka, sylhet or chattogram.`;
  const place = findPlace(id === null ? key : id.toLowerCase());
  if (!place) return `No place '${id}'. Find your union's id at https://www.futels.com/developers#weather-box`;
  const lang = params.get("lang") ?? "bn";
  if (lang !== "en" && lang !== "bn") return "lang must be en or bn.";
  const theme = params.get("theme") ?? "light";
  if (theme !== "light" && theme !== "dark") return "theme must be light or dark.";
  const days = Number(params.get("days") ?? "4");
  if (!Number.isInteger(days) || days < 0 || days > 6) return "days must be a whole number from 0 to 6.";
  return { place, lang, theme, days };
}

const BN = "০১২৩৪৫৬৭৮৯";
const digits = (s: string | number, bn: boolean) => (bn ? String(s).replace(/\d/g, (d) => BN[Number(d)]) : String(s));
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const deg = (n: number | null, bn: boolean) => (n === null ? "–" : `${digits(Math.round(n), bn)}<span class="d">°</span>`);

const WEEKDAYS = {
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  bn: ["রবি", "সোম", "মঙ্গল", "বুধ", "বৃহঃ", "শুক্র", "শনি"],
};

// Simple stroke icons on a 24×24 grid.
const SUN = '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/>';
const CLOUD = '<path d="M7 18.5h10a4 4 0 0 0 .4-8 5.5 5.5 0 0 0-10.6 1.3A3.4 3.4 0 0 0 7 18.5Z"/>';
const ICONS: Record<Condition, string> = {
  clear: SUN,
  partly: '<circle cx="8.5" cy="8.5" r="3.2"/><path d="M8.5 2.6v1.4M2.6 8.5h1.4M4.3 4.3l1 1M12.7 4.3l-1 1"/><path d="M9 19.5h8.5a3.5 3.5 0 0 0 .3-7 4.8 4.8 0 0 0-9.2 1.1A3 3 0 0 0 9 19.5Z"/>',
  cloudy: CLOUD,
  fog: '<path d="M7 13.5h10a4 4 0 0 0 .4-8 5.5 5.5 0 0 0-10.6 1.3A3.4 3.4 0 0 0 7 13.5ZM4 17h16M6 20.5h12"/>',
  lightrain: '<path d="M7 15.5h10a4 4 0 0 0 .4-8 5.5 5.5 0 0 0-10.6 1.3A3.4 3.4 0 0 0 7 15.5Z"/><path d="M10 18.5l-.6 2M14 18.5l-.6 2"/>',
  rain: '<path d="M7 14.5h10a4 4 0 0 0 .4-8 5.5 5.5 0 0 0-10.6 1.3A3.4 3.4 0 0 0 7 14.5Z"/><path d="M8.5 17.5l-1 3M12.5 17.5l-1 3M16.5 17.5l-1 3"/>',
  heavyrain: '<path d="M7 13.5h10a4 4 0 0 0 .4-8 5.5 5.5 0 0 0-10.6 1.3A3.4 3.4 0 0 0 7 13.5Z"/><path d="M7.5 16l-1.4 4.5M11.5 16l-1.4 4.5M15.5 16l-1.4 4.5M19 16l-1 3"/>',
  thunder: '<path d="M7 13.5h10a4 4 0 0 0 .4-8 5.5 5.5 0 0 0-10.6 1.3A3.4 3.4 0 0 0 7 13.5Z"/><path d="M12.5 14.5l-2.5 4h3l-2 4"/>',
};
// At night the sun is a moon.
const MOON = "M15.5 4.5a7.5 7.5 0 1 0 4 12.6A6.2 6.2 0 0 1 15.5 4.5Z";
const NIGHT: Partial<Record<Condition, string>> = {
  clear: `<path d="${MOON}"/>`,
  partly: `<path transform="translate(.6 .1) scale(.5)" vector-effect="non-scaling-stroke" d="${MOON}"/><path d="M9 19.5h8.5a3.5 3.5 0 0 0 .3-7 4.8 4.8 0 0 0-9.2 1.1A3 3 0 0 0 9 19.5Z"/>`,
};
const icon = (symbol: string, cls: string) => {
  const c = conditionOf(symbol);
  return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${(symbol.endsWith("_night") && NIGHT[c]) || ICONS[c]}</svg>`;
};

/** The box as a page, as it is at the moment `now`. Without data, or once the forecast has run out, it says so. */
export function embedHtml(data: Pick<DistrictClimate, "now" | "hours" | "days"> | null, o: EmbedOptions, now = Date.now()): string {
  const bn = o.lang === "bn";
  const copy = CLIMATE_COPY[o.lang];
  const place = o.place[o.lang];
  const where = placeWhere(o.place, o.lang);
  const weather = data && nowAt(data, now);
  const link = `https://www.futels.com${bn ? "" : "/en"}/futels-climate`;
  const dark = o.theme === "dark";

  let body: string;
  if (!data || !weather) {
    body = `<p class="none">${bn ? "পূর্বাভাস এই মুহূর্তে আনা গেলো না।" : "The forecast couldn't be loaded just now."}</p>`;
  } else {
    const today = new Date(now + 6 * 3600_000).toISOString().slice(0, 10);
    const days = data.days.filter((d) => d.date >= today);
    const first = days[0];
    // From 2 pm the forecast has no high for today any more (lib/climate/met.ts), only the coming night's low.
    const range = first && (first.max === null
      ? `<span>${bn ? "আজ রাতে" : "Tonight"}</span> <b>${deg(first.min, bn)}</b>`
      : `<span>${bn ? "আজ" : "Today"}</span> <b>${deg(first.max, bn)}</b> / ${deg(first.min, bn)}`);
    const nowCondition = conditionOf(weather.symbol);
    const strip = days.slice(1, 1 + o.days).map((d) => {
      const wd = WEEKDAYS[o.lang][new Date(`${d.date}T00:00:00Z`).getUTCDay()];
      return `<li><span class="wd">${wd}</span>${icon(d.symbol, "si")}<span class="hl"><b>${deg(d.max, bn)}</b> ${deg(d.min, bn)}</span></li>`;
    });
    body = `
<div class="now">
  ${icon(weather.symbol, "ni")}
  <div>
    <p class="t">${deg(weather.temp, bn)}</p>
    <p class="c">${esc(copy.conditions[nowCondition])}</p>
  </div>
  ${first ? `<p class="today">${range}${first.rain >= 1 ? `<br><span>${bn ? "বৃষ্টি" : "Rain"} ${digits(Math.round(first.rain), bn)} ${bn ? "মিমি" : "mm"}</span>` : ""}</p>` : ""}
</div>
${strip.length ? `<ul class="days">${strip.join("")}</ul>` : ""}`;
  }

  return `<!doctype html>
<html lang="${o.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>${esc(place)} · Futels Climate</title>
<style>
@font-face{font-family:"Tiro Bangla";src:url(/embed/tiro-bangla.woff2) format("woff2");font-display:swap;unicode-range:U+0964-0965,U+0980-09FF,U+200C-200D,U+25CC}
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:transparent}
body{font:15px/1.35 ${bn ? '"Tiro Bangla",' : ""}system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:${dark ? "#f3f3f5" : "#141416"}}
.d{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.card{border-radius:20px;padding:14px 18px 12px;background:${dark ? "#1c1d22" : "#fff"};border:1px solid ${dark ? "#2c2d33" : "rgba(0,0,0,.08)"};min-height:100vh}
.top{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.place{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600;font-size:16px}
.place small{margin-left:5px;font-weight:400;font-size:12.5px;color:${dark ? "#a6a6ad" : "#6b6a70"}}
.brand{flex:none;font-size:12px;color:${dark ? "#a6a6ad" : "#6b6a70"};text-decoration:none}
.brand:hover{text-decoration:underline}
.now{display:flex;align-items:center;gap:12px;margin-top:8px}
svg{fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.ni{width:44px;height:44px;flex:none;color:${dark ? "#f6c453" : "#e0a31a"}}
.t{font-size:38px;font-weight:600;line-height:1;letter-spacing:-.5px}
.c{font-size:14px;color:${dark ? "#c7c7cd" : "#4b4a50"};margin-top:2px}
.today{margin-left:auto;text-align:right;font-size:14px}
.today span{color:${dark ? "#a6a6ad" : "#6b6a70"};font-size:13px}
.days{list-style:none;display:flex;gap:4px;margin-top:10px;padding-top:10px;border-top:1px solid ${dark ? "#2c2d33" : "rgba(0,0,0,.07)"}}
.days li{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;font-size:13px}
.wd{color:${dark ? "#a6a6ad" : "#6b6a70"}}
.si{width:24px;height:24px;color:${dark ? "#d7d7dc" : "#55545a"}}
.hl{white-space:nowrap;color:${dark ? "#a6a6ad" : "#6b6a70"}}
.hl b{color:inherit;color:${dark ? "#f3f3f5" : "#141416"};font-weight:600}
.none{margin-top:12px;color:${dark ? "#c7c7cd" : "#4b4a50"}}
.src{margin-top:10px;font-size:11px;color:${dark ? "#8b8b93" : "#8a888d"}}
.src a{color:inherit}
</style></head>
<body><div class="card">
<div class="top"><p class="place">${esc(place)}${where ? ` <small>${esc(where)}</small>` : ""}</p><a class="brand" href="${link}" target="_blank" rel="noopener">Futels Climate ↗</a></div>
${body}
<p class="src">${bn ? "তথ্য" : "Data"}: <a href="https://api.met.no/" target="_blank" rel="noopener">MET Norway</a> (CC BY 4.0)</p>
</div><script>${EMBED_SCRIPT}</script></body></html>`;
}
