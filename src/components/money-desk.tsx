"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import type { Lang } from "@/lib/i18n-paths";
import { loan, profit, savings, toNumber } from "@/lib/money";

// The Finance page's money desk: three small calculators behind one set of tabs. Everything is
// worked out in the browser; nothing typed here is sent anywhere. The big answer ticks to its new
// value and the bars slide (transform and width only), and both stand still for reduced motion.

export type DeskLabels = {
  tabs: { profit: string; loan: string; savings: string };
  tablist: string;
  example: string;
  privacy: string;
  advice: string;
  fullPlan: string;
  fullPlanHref: string;
  profit: {
    cost: string; price: string; units: string; fixed: string; fixedHint: string;
    headline: string; lossHeadline: string; perItem: string; margin: string; breakEven: string;
    breakEvenValue: string; never: string; sales: string; goods: string; fixedShort: string; keep: string; loss: string;
    verdictProfit: string; verdictLoss: string; verdictBelow: string;
  };
  loan: {
    amount: string; rate: string; rateHint: string; months: string; monthsValue: string;
    headline: string; totalInterest: string; totalPaid: string; principal: string; interest: string;
    owedTitle: string; yearShort: string; summary: string;
  };
  savings: {
    perMonth: string; rate: string; rateHint: string; years: string; yearsValue: string;
    headline: string; deposited: string; earned: string; growthTitle: string; yearShort: string; summary: string; note: string;
  };
};

type Tab = "profit" | "loan" | "savings";
const TABS: Tab[] = ["profit", "loan", "savings"];
const HASH_EVENT = "futels-desk-tab";

// The open tab lives in the address (#profit, #loan, #savings), so a link can open the right one.
const subscribeHash = (onChange: () => void) => {
  window.addEventListener("hashchange", onChange);
  window.addEventListener(HASH_EVENT, onChange);
  return () => {
    window.removeEventListener("hashchange", onChange);
    window.removeEventListener(HASH_EVENT, onChange);
  };
};
const tabFromHash = (hash: string): Tab => {
  const h = hash.replace("#", "");
  if (h === "loan" || h === "savings") return h;
  return "profit";
};

const reduceMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A number that ticks to its new value. It writes the text itself, so React doesn't re-render. */
function Ticker({ value, format, className }: { value: number; format: (n: number) => string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(value);
  const formatRef = useRef(format);
  useEffect(() => {
    formatRef.current = format;
  });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const from = shown.current;
    if (from === value || reduceMotion()) {
      shown.current = value;
      el.textContent = formatRef.current(value);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min((now - start) / 360, 1);
      const v = from + (value - from) * (1 - (1 - p) ** 3);
      shown.current = v;
      el.textContent = formatRef.current(v);
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <span ref={ref} className={className}>{format(value)}</span>;
}

type Scale = "linear" | "log";
const SLIDER_STEPS = 1000;

/** A number box with a slider under it. The box takes any number; the slider covers the usual range. */
function Field({
  label, hint, value, onChange, min, max, step, scale = "linear", prefix, suffix, display, localize = (v) => v,
}: {
  label: string; hint?: string; value: string; onChange: (v: string) => void;
  /** Writes a slider's number in the page's digits (typed text is kept as typed). */
  localize?: (v: string) => string;
  min: number; max: number; step: number; scale?: Scale; prefix?: string; suffix?: string; display?: string;
}) {
  const id = useId();
  const n = toNumber(value);
  const toSlider = (v: number) => {
    const c = Math.min(Math.max(v, min), max);
    if (scale === "log") return Math.round((SLIDER_STEPS * Math.log(Math.max(c, min) / min)) / Math.log(max / min));
    return c;
  };
  const fromSlider = (s: number) => {
    if (scale === "linear") return s;
    const raw = min * (max / min) ** (s / SLIDER_STEPS);
    const mag = 10 ** Math.max(Math.floor(Math.log10(raw)) - 1, 0);
    return Math.round(raw / mag) * mag;
  };
  const sliderValue = toSlider(n);
  const sliderMin = scale === "log" ? 0 : min;
  const sliderMax = scale === "log" ? SLIDER_STEPS : max;
  const fill = ((sliderValue - sliderMin) / (sliderMax - sliderMin)) * 100;
  return (
    <div className="md-field">
      <div className="md-field-top">
        <label htmlFor={id}>{label}</label>
        <span className="md-input">
          {prefix && <i aria-hidden="true">{prefix}</i>}
          <input
            id={id}
            inputMode="decimal"
            value={value}
            onChange={(e) => onChange(e.target.value.slice(0, 12))}
            aria-describedby={hint ? `${id}-hint` : undefined}
          />
          {suffix && <i aria-hidden="true">{suffix}</i>}
        </span>
      </div>
      <input
        type="range"
        className="md-range"
        min={sliderMin}
        max={sliderMax}
        step={scale === "log" ? 1 : step}
        value={sliderValue}
        onChange={(e) => onChange(localize(String(fromSlider(Number(e.target.value)))))}
        aria-label={label}
        aria-valuetext={display ?? value}
        style={{ "--fill": `${fill}%` } as React.CSSProperties}
      />
      {hint && <small id={`${id}-hint`}>{hint}</small>}
    </div>
  );
}

/** Under a long row of yearly bars, label only the first, the last and every fifth year. */
const showYear = (i: number, count: number) => count <= 6 || i === 0 || i === count - 1 || (i + 1) % 5 === 0;

const fill = (template: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, v), template);

export function MoneyDesk({ lang, labels }: { lang: Lang; labels: DeskLabels }) {
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash, () => "");
  const tab = tabFromHash(hash);
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ profit: null, loan: null, savings: null });

  const nf = new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-IN", { maximumFractionDigits: 0 });
  const nf1 = new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-IN", { maximumFractionDigits: 1 });
  const taka = (n: number) => `${n < -0.5 ? "−" : ""}৳${nf.format(Math.abs(Math.round(n)))}`;
  const num = (n: number) => nf.format(Math.round(n));

  // On the Bangla page the boxes show Bangla digits too (English digits typed in still work).
  const local = (v: string) => (lang === "bn" ? v.replace(/[0-9]/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]) : v);
  const [p, setP] = useState(() => ({ cost: local("60"), price: local("100"), units: local("500"), fixed: local("12000") }));
  const [l, setL] = useState(() => ({ amount: local("500000"), rate: local("14"), months: local("36") }));
  const [s, setS] = useState(() => ({ perMonth: local("2000"), rate: local("8"), years: local("5") }));

  const choose = (next: Tab, focus = false) => {
    window.history.replaceState(null, "", `#${next}`);
    window.dispatchEvent(new Event(HASH_EVENT));
    if (focus) tabRefs.current[next]?.focus();
  };
  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    const i = TABS.indexOf(tab);
    if (event.key === "ArrowRight") choose(TABS[(i + 1) % TABS.length], true);
    else if (event.key === "ArrowLeft") choose(TABS[(i + TABS.length - 1) % TABS.length], true);
    else return;
    event.preventDefault();
  };

  // ---- profit
  const pr = profit(toNumber(p.cost), toNumber(p.price), toNumber(p.units), toNumber(p.fixed));
  const pState = pr.perItem <= 0 ? "below" : pr.monthly >= 0 ? "profit" : "loss";
  const pTotal = Math.max(pr.sales, pr.goods + pr.fixed, 1);
  const pct = (v: number) => `${Math.max((v / pTotal) * 100, 0)}%`;

  // ---- loan
  const lAmount = toNumber(l.amount);
  const lMonths = Math.min(Math.round(toNumber(l.months)), 360);
  const ln = loan(lAmount, Math.min(toNumber(l.rate), 60), lMonths);
  const principalShare = ln.totalPaid > 0 ? (lAmount / ln.totalPaid) * 100 : 100;

  // ---- savings
  const sYears = Math.min(Math.max(toNumber(s.years), 0), 40);
  const sv = savings(toNumber(s.perMonth), Math.min(toNumber(s.rate), 30), sYears);
  const svMax = Math.max(sv.total, 1);

  const panelId = (t: Tab) => `md-panel-${t}`;
  return (
    <div className="md" data-tab={tab}>
      {/* Anchors so #profit, #loan and #savings (and the old #profit-check) land on the desk. */}
      <span id="profit" className="md-anchor" aria-hidden="true" />
      <span id="loan" className="md-anchor" aria-hidden="true" />
      <span id="savings" className="md-anchor" aria-hidden="true" />
      <span id="profit-check" className="md-anchor" aria-hidden="true" />

      <div className="md-tabs" role="tablist" aria-label={labels.tablist} style={{ "--i": TABS.indexOf(tab) } as React.CSSProperties}>
        <span className="md-tab-glass" aria-hidden="true" />
        {TABS.map((t) => (
          <button
            key={t}
            ref={(el) => { tabRefs.current[t] = el; }}
            type="button"
            role="tab"
            id={`md-tab-${t}`}
            aria-selected={tab === t}
            aria-controls={panelId(t)}
            tabIndex={tab === t ? 0 : -1}
            onClick={() => choose(t)}
            onKeyDown={onTabKey}
          >
            {labels.tabs[t]}
          </button>
        ))}
      </div>

      {/* ---------------- profit ---------------- */}
      <div className="md-body" role="tabpanel" id={panelId("profit")} aria-labelledby="md-tab-profit" hidden={tab !== "profit"} data-state={pState}>
        <div className="md-inputs">
          <p className="md-example">{labels.example}</p>
          <Field localize={local} label={labels.profit.cost} prefix="৳" value={p.cost} onChange={(v) => setP({ ...p, cost: v })} min={0} max={20000} step={5} display={taka(toNumber(p.cost))} />
          <Field localize={local} label={labels.profit.price} prefix="৳" value={p.price} onChange={(v) => setP({ ...p, price: v })} min={0} max={20000} step={5} display={taka(toNumber(p.price))} />
          <Field localize={local} label={labels.profit.units} value={p.units} onChange={(v) => setP({ ...p, units: v })} min={0} max={5000} step={10} display={num(toNumber(p.units))} />
          <Field localize={local} label={labels.profit.fixed} hint={labels.profit.fixedHint} prefix="৳" value={p.fixed} onChange={(v) => setP({ ...p, fixed: v })} min={1000} max={2000000} step={1} scale="log" display={taka(toNumber(p.fixed))} />
        </div>
        <div className="md-summary" aria-live="polite">
          <p className="md-result-label">{pState === "profit" ? labels.profit.headline : labels.profit.lossHeadline}</p>
          <Ticker className="md-big" value={pState === "profit" ? pr.monthly : Math.abs(pr.monthly)} format={taka} />
          <p className="md-verdict">
            {pState === "below" ? labels.profit.verdictBelow : pState === "profit" ? labels.profit.verdictProfit : labels.profit.verdictLoss}
          </p>
          <div className="md-stack" aria-hidden="true">
            <span className="md-seg md-seg-goods" style={{ width: pct(pr.goods) }} />
            <span className="md-seg md-seg-fixed" style={{ width: pct(pr.fixed) }} />
            <span className="md-seg md-seg-keep" style={{ width: pct(Math.max(pr.monthly, 0)) }} />
            {pr.monthly < 0 && <span className="md-sales-mark" style={{ left: pct(pr.sales) }} />}
          </div>
        </div>
        <div className="md-details">
          <dl className="md-legend">
            <div><dt><i className="md-key md-key-sales" />{labels.profit.sales}</dt><dd>{taka(pr.sales)}</dd></div>
            <div><dt><i className="md-key md-key-goods" />{labels.profit.goods}</dt><dd>{taka(pr.goods)}</dd></div>
            <div><dt><i className="md-key md-key-fixed" />{labels.profit.fixedShort}</dt><dd>{taka(pr.fixed)}</dd></div>
            <div><dt><i className={`md-key ${pr.monthly >= 0 ? "md-key-keep" : "md-key-loss"}`} />{pr.monthly >= 0 ? labels.profit.keep : labels.profit.loss}</dt><dd>{taka(Math.abs(pr.monthly))}</dd></div>
          </dl>
          <dl className="md-stats">
            <div><dt>{labels.profit.perItem}</dt><dd>{taka(pr.perItem)}</dd></div>
            <div><dt>{labels.profit.margin}</dt><dd>{pr.margin < 0 ? "−" : ""}{nf1.format(Math.abs(pr.margin))}%</dd></div>
            <div><dt>{labels.profit.breakEven}</dt><dd>{pr.breakEven === null ? labels.profit.never : fill(labels.profit.breakEvenValue, { n: num(pr.breakEven) })}</dd></div>
          </dl>
        </div>
      </div>

      {/* ---------------- loan ---------------- */}
      <div className="md-body" role="tabpanel" id={panelId("loan")} aria-labelledby="md-tab-loan" hidden={tab !== "loan"}>
        <div className="md-inputs">
          <p className="md-example">{labels.example}</p>
          <Field localize={local} label={labels.loan.amount} prefix="৳" value={l.amount} onChange={(v) => setL({ ...l, amount: v })} min={10000} max={10000000} step={1} scale="log" display={taka(lAmount)} />
          <Field localize={local} label={labels.loan.rate} hint={labels.loan.rateHint} suffix="%" value={l.rate} onChange={(v) => setL({ ...l, rate: v })} min={0} max={30} step={0.25} display={`${l.rate}%`} />
          <Field localize={local} label={labels.loan.months} value={l.months} onChange={(v) => setL({ ...l, months: v })} min={1} max={180} step={1} display={fill(labels.loan.monthsValue, { n: num(lMonths) })} />
        </div>
        <div className="md-summary" aria-live="polite">
          <p className="md-result-label">{labels.loan.headline}</p>
          <Ticker className="md-big" value={ln.monthly} format={taka} />
          <p className="md-verdict">{fill(labels.loan.summary, { monthly: taka(ln.monthly), n: num(lMonths) })}</p>
          <div className="md-stack" aria-hidden="true">
            <span className="md-seg md-seg-keep" style={{ width: `${principalShare}%` }} />
            <span className="md-seg md-seg-goods" style={{ width: `${100 - principalShare}%` }} />
          </div>
        </div>
        <div className="md-details">
          <dl className="md-legend">
            <div><dt><i className="md-key md-key-keep" />{labels.loan.principal}</dt><dd>{taka(lAmount)}</dd></div>
            <div><dt><i className="md-key md-key-goods" />{labels.loan.interest}</dt><dd>{taka(ln.interest)}</dd></div>
          </dl>
          <div className="md-chart">
            <p className="md-chart-title">{labels.loan.owedTitle}</p>
            <div className="md-bars" aria-hidden="true">
              {ln.owedByYear.slice(0, 15).map((owed, i) => (
                <span key={i} className="md-bar-col">
                  <span className="md-bar md-bar-owed" style={{ transform: `scaleY(${lAmount > 0 ? Math.max(owed / lAmount, 0.015) : 0})` }} />
                  {showYear(i, Math.min(ln.owedByYear.length, 15)) && <em>{fill(labels.loan.yearShort, { n: num(i + 1) })}</em>}
                </span>
              ))}
            </div>
          </div>
          <dl className="md-stats">
            <div><dt>{labels.loan.totalInterest}</dt><dd>{taka(ln.interest)}</dd></div>
            <div><dt>{labels.loan.totalPaid}</dt><dd>{taka(ln.totalPaid)}</dd></div>
          </dl>
        </div>
      </div>

      {/* ---------------- savings ---------------- */}
      <div className="md-body" role="tabpanel" id={panelId("savings")} aria-labelledby="md-tab-savings" hidden={tab !== "savings"}>
        <div className="md-inputs">
          <p className="md-example">{labels.example}</p>
          <Field localize={local} label={labels.savings.perMonth} prefix="৳" value={s.perMonth} onChange={(v) => setS({ ...s, perMonth: v })} min={100} max={200000} step={1} scale="log" display={taka(toNumber(s.perMonth))} />
          <Field localize={local} label={labels.savings.rate} hint={labels.savings.rateHint} suffix="%" value={s.rate} onChange={(v) => setS({ ...s, rate: v })} min={0} max={15} step={0.25} display={`${s.rate}%`} />
          <Field localize={local} label={labels.savings.years} value={s.years} onChange={(v) => setS({ ...s, years: v })} min={1} max={20} step={1} display={fill(labels.savings.yearsValue, { n: num(sYears) })} />
        </div>
        <div className="md-summary" aria-live="polite">
          <p className="md-result-label">{labels.savings.headline}</p>
          <Ticker className="md-big" value={sv.total} format={taka} />
          <p className="md-verdict">{fill(labels.savings.summary, { earned: taka(sv.earned), n: num(sYears) })}</p>
        </div>
        <div className="md-details">
          <div className="md-chart">
            <p className="md-chart-title">{labels.savings.growthTitle}</p>
            <div className="md-bars" aria-hidden="true">
              {sv.byYear.slice(0, 20).map((y, i) => (
                <span key={i} className="md-bar-col">
                  <span className="md-bar md-bar-earned" style={{ transform: `scaleY(${y.value / svMax})` }} />
                  <span className="md-bar md-bar-deposit" style={{ transform: `scaleY(${y.deposited / svMax})` }} />
                  {showYear(i, Math.min(sv.byYear.length, 20)) && <em>{fill(labels.savings.yearShort, { n: num(i + 1) })}</em>}
                </span>
              ))}
            </div>
          </div>
          <dl className="md-legend">
            <div><dt><i className="md-key md-key-deposit" />{labels.savings.deposited}</dt><dd>{taka(sv.deposited)}</dd></div>
            <div><dt><i className="md-key md-key-keep" />{labels.savings.earned}</dt><dd>{taka(sv.earned)}</dd></div>
          </dl>
          <p className="md-note">{labels.savings.note}</p>
        </div>
      </div>

      <div className="md-foot">
        <p>
          <svg className="md-lock" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <rect x="3" y="7" width="10" height="7" rx="2" fill="currentColor" />
            <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" fill="none" stroke="currentColor" strokeWidth="1.5" />
          </svg>
          {labels.privacy} {labels.advice}
        </p>
        <a className="pill pill-dark" href={labels.fullPlanHref}>{labels.fullPlan}</a>
      </div>
    </div>
  );
}
