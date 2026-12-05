"use client";

import { useState } from "react";
import type { ClimateCopy } from "@/lib/climate/copy";
import { againstNormal, baseline, trendPerDecade } from "@/lib/climate/normals";
import type { ClimateNormals, DayForecast } from "@/lib/climate/types";
import type { Lang } from "@/lib/i18n-paths";

// "Climate: Dhaka": the district's climate, not its weather. How this week's forecast compares with the
// 1991-2020 normal, the normal year month by month (rain bars, day and night lines), and every year since 1981
// as coloured stripes with the long-term trend.

const W = 640, H = 230, PAD = { l: 34, r: 34, t: 26, b: 30 };

/** Blue (cooler) to red (warmer) for a yearly anomaly in °C. */
function stripeColour(a: number): string {
  const t = Math.max(-1, Math.min(1, a / 0.8));
  const cool = [33, 102, 172], mid = [247, 247, 247], warm = [178, 24, 43];
  const to = t < 0 ? cool : warm;
  const k = Math.abs(t);
  return `rgb(${mid.map((v, i) => Math.round(v + (to[i] - v) * k)).join(",")})`;
}

export function ClimateHistory({ lang, copy, place, normals, districtKey, days, thisMonth }: {
  lang: Lang;
  copy: ClimateCopy;
  place: string;
  normals: ClimateNormals;
  districtKey: string;
  days: DayForecast[];
  /** 0-11, this month in Bangladesh (highlighted in the chart). */
  thisMonth: number;
}) {
  const c = copy.climate;
  const locale = lang === "bn" ? "bn-BD" : "en-GB";
  const [hoverMonth, setHoverMonth] = useState<number | null>(null);
  const n = normals.districts[districtKey];
  if (!n) return null;

  const f0 = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const f1 = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const yearFmt = new Intl.NumberFormat(locale, { useGrouping: false });
  const monthName = (m: number, style: "long" | "short") =>
    new Intl.DateTimeFormat(locale, { month: style, timeZone: "UTC" }).format(new Date(Date.UTC(2021, m, 15)));

  // This week against normal.
  const vs = againstNormal(n.months, days);
  const vsText = (d: number | null) =>
    d === null ? null : Math.abs(d) < 0.5 ? c.near : (d > 0 ? c.warmer : c.cooler).replace("{n}", f1.format(Math.abs(d)));
  const vsClass = (d: number | null) => (d === null || Math.abs(d) < 0.5 ? "is-near" : d > 0 ? "is-warm" : "is-cool");

  // The month chart.
  const temps = n.months.flatMap((m) => [m.hi, m.lo]);
  const tMin = Math.floor(Math.min(...temps) / 5) * 5, tMax = Math.ceil(Math.max(...temps) / 5) * 5;
  const rMax = Math.max(100, Math.ceil(Math.max(...n.months.map((m) => m.rain)) / 100) * 100);
  const cw = (W - PAD.l - PAD.r) / 12;
  const x = (i: number) => PAD.l + cw * i + cw / 2;
  const yT = (t: number) => PAD.t + (H - PAD.t - PAD.b) * (1 - (t - tMin) / (tMax - tMin));
  const yR = (r: number) => H - PAD.b - (H - PAD.t - PAD.b) * (r / rMax);
  const line = (key: "hi" | "lo") => n.months.map((m, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${yT(m[key]).toFixed(1)}`).join(" ");
  const shown = hoverMonth ?? thisMonth;
  const sm = n.months[shown];
  const wetDays = Math.round(sm.wet);
  const monthLine = (wetDays < 1 ? c.monthLineDry : wetDays === 1 ? c.monthLineOne : c.monthLine)
    .replace("{month}", monthName(shown, "long"))
    .replace("{hi}", f0.format(sm.hi))
    .replace("{lo}", f0.format(sm.lo))
    .replace("{rain}", f0.format(sm.rain))
    .replace("{wet}", f0.format(wetDays));

  // Every year since 1981.
  const [from, to] = normals.years;
  const base = baseline(n, normals.years, normals.normals);
  const trend = trendPerDecade(n.temp);
  const fromText = yearFmt.format(from);
  const trendText = (Math.abs(trend) < 0.05 ? c.trendFlat : trend > 0 ? c.trendUp : c.trendDown)
    .replace("{from}", fromText)
    .replace("{place}", place)
    .replace("{n}", new Intl.NumberFormat(locale, { maximumFractionDigits: 2, minimumFractionDigits: 1 }).format(Math.abs(trend)));
  const warmestIdx = n.temp.indexOf(Math.max(...n.temp));
  const warmest = c.warmest.replace("{year}", yearFmt.format(from + warmestIdx)).replace("{t}", f1.format(n.temp[warmestIdx]));

  return (
    <section className="clim-climate" aria-labelledby="clim-climate-title">
      <h2 id="clim-climate-title" className="clim-h2">{c.title.replace("{place}", place)}</h2>
      <p className="clim-climate-intro">{c.intro.replace("{place}", place)}</p>

      <div className="clim-climate-grid">
        <div className="clim-climate-card">
          <h3>{c.weekTitle}</h3>
          <dl className="clim-vs">
            <div className={vsClass(vs.day)}>
              <dt>{c.days}</dt>
              <dd>{vsText(vs.day) ?? "–"}</dd>
            </div>
            <div className={vsClass(vs.night)}>
              <dt>{c.nights}</dt>
              <dd>{vsText(vs.night) ?? "–"}</dd>
            </div>
          </dl>
          <h3 className="clim-years-title">{c.yearsTitle.replace("{from}", fromText)}</h3>
          <svg className="clim-stripes" viewBox={`0 0 ${n.temp.length} 10`} preserveAspectRatio="none" role="img" aria-label={`${c.yearsNote} ${trendText}`}>
            {n.temp.map((t, i) => (
              <rect key={i} x={i} y={0} width={1.02} height={10} fill={stripeColour(t - base)}>
                <title>{`${yearFmt.format(from + i)}: ${f1.format(t)} °C`}</title>
              </rect>
            ))}
          </svg>
          <p className="clim-stripes-axis"><span>{fromText}</span><span>{yearFmt.format(to)}</span></p>
          <p className="clim-trend">{trendText} {warmest}</p>
          <p className="clim-small">{c.yearsNote}</p>
        </div>

        <div className="clim-climate-card">
          <h3>{c.monthsTitle} <span className="clim-h3-note">· {c.monthsNote}</span></h3>
          <svg className="clim-months" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${c.monthsTitle}. ${monthLine}`} onMouseLeave={() => setHoverMonth(null)}>
            {n.months.map((m, i) => (
              <g key={i} onMouseEnter={() => setHoverMonth(i)} onClick={() => setHoverMonth(i)} className={i === shown ? "is-on" : undefined}>
                <rect className="clim-month-hit" x={PAD.l + cw * i} y={PAD.t - 16} width={cw} height={H - PAD.t - PAD.b + 16} />
                <rect className="clim-month-bar" x={x(i) - cw * 0.3} y={yR(m.rain)} width={cw * 0.6} height={H - PAD.b - yR(m.rain)} rx={3} />
                <text className="clim-month-label" x={x(i)} y={H - 10} textAnchor="middle">{monthName(i, "short")}</text>
              </g>
            ))}
            <path d={line("hi")} className="clim-line-hi" />
            <path d={line("lo")} className="clim-line-lo" />
            {n.months.map((m, i) => (
              <g key={i} className={i === shown ? "clim-dots is-on" : "clim-dots"}>
                <circle cx={x(i)} cy={yT(m.hi)} r={i === shown ? 4.5 : 3} className="clim-dot-hi" />
                <circle cx={x(i)} cy={yT(m.lo)} r={i === shown ? 4.5 : 3} className="clim-dot-lo" />
              </g>
            ))}
            <text className="clim-axis" x={PAD.l - 6} y={yT(tMax) + 4} textAnchor="end">{f0.format(tMax)}°</text>
            <text className="clim-axis" x={PAD.l - 6} y={yT(tMin) + 4} textAnchor="end">{f0.format(tMin)}°</text>
            <text className="clim-axis is-rain" x={W - PAD.r + 6} y={yR(rMax) + 4}>{f0.format(rMax)}</text>
            <text className="clim-axis is-rain" x={W - PAD.r + 6} y={yR(0) + 4}>{f0.format(0)}</text>
          </svg>
          <p className="clim-month-line" aria-live="polite">{monthLine}</p>
          <ul className="clim-key">
            <li className="is-hi">{c.hi}</li>
            <li className="is-lo">{c.lo}</li>
            <li className="is-rain">{c.rain} ({copy.unitMm})</li>
          </ul>
        </div>
      </div>
      <p className="clim-small">{c.source}</p>
    </section>
  );
}
