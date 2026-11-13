"use client";

import { useState } from "react";
import type { Lang } from "@/lib/i18n-paths";

/** The calculator's text, translated on the server (components/pages/finance.tsx). */
export type CalculatorLabels = {
  example: string;
  cost: string;
  price: string;
  units: string;
  fixed: string;
  fixedHint: string;
  perItem: string;
  margin: string;
  monthly: string;
  breakEven: string;
  breakEvenNever: string;
  itemsPerMonth: string;
  sold: string;
  breakEvenMark: string;
  verdictProfit: string;
  verdictLoss: string;
  verdictBelowCost: string;
  note: string;
};

const FIELDS = ["cost", "price", "units", "fixed"] as const;
type Field = (typeof FIELDS)[number];
const START: Record<Field, string> = { cost: "60", price: "100", units: "500", fixed: "12000" };

// Bangla digits typed on a Bangla keyboard count too.
const toNumber = (text: string) => {
  const ascii = text.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/[^\d.]/g, "");
  const n = Number.parseFloat(ascii);
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

/** "Is your price right?": cost, price, sales and fixed costs in; profit and break-even out. */
export function ProfitCalculator({ lang, labels }: { lang: Lang; labels: CalculatorLabels }) {
  const [values, setValues] = useState(START);
  const num = new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-IN", { maximumFractionDigits: 0 });
  const taka = (n: number) => `${n < 0 ? "−" : ""}৳${num.format(Math.abs(Math.round(n)))}`;

  const cost = toNumber(values.cost);
  const price = toNumber(values.price);
  const units = toNumber(values.units);
  const fixed = toNumber(values.fixed);
  const perItem = price - cost;
  const margin = price > 0 ? (perItem / price) * 100 : 0;
  const monthly = perItem * units - fixed;
  const breakEven = perItem > 0 ? Math.ceil(fixed / perItem) : null;

  const scale = Math.max(units, breakEven ?? units, 1) * 1.25;
  const filled = Math.min(units / scale, 1) * 100;
  const mark = breakEven === null ? null : Math.min(breakEven / scale, 1) * 100;
  const state = perItem <= 0 ? "below" : monthly >= 0 ? "profit" : "loss";
  const verdict = state === "below" ? labels.verdictBelowCost : state === "profit" ? labels.verdictProfit : labels.verdictLoss;

  const label: Record<Field, string> = { cost: labels.cost, price: labels.price, units: labels.units, fixed: labels.fixed };
  return (
    <div className="fin-calc" data-state={state}>
      <div className="fin-calc-inputs">
        <span className="fw-demo-tag fin-tag">{labels.example}</span>
        {FIELDS.map((field) => (
          <label key={field} className="fin-field">
            <span>{label[field]}</span>
            <span className="fin-input">
              {field !== "units" && <i aria-hidden="true">৳</i>}
              <input
                inputMode="numeric"
                value={values[field]}
                onChange={(event) => setValues((v) => ({ ...v, [field]: event.target.value.slice(0, 12) }))}
                aria-describedby={field === "fixed" ? "fin-fixed-hint" : undefined}
              />
            </span>
            {field === "fixed" && <small id="fin-fixed-hint">{labels.fixedHint}</small>}
          </label>
        ))}
      </div>

      <div className="fin-calc-result" aria-live="polite">
        <p className="fin-verdict">{verdict}</p>
        <dl className="fin-stats">
          <div><dt>{labels.perItem}</dt><dd>{taka(perItem)}</dd></div>
          <div><dt>{labels.margin}</dt><dd>{margin < 0 ? "−" : ""}{num.format(Math.abs(Math.round(margin)))}%</dd></div>
          <div className="fin-stat-big"><dt>{labels.monthly}</dt><dd>{taka(monthly)}</dd></div>
          <div>
            <dt>{labels.breakEven}</dt>
            <dd>{breakEven === null ? labels.breakEvenNever : labels.itemsPerMonth.replace("{n}", num.format(breakEven))}</dd>
          </div>
        </dl>
        <div className="fin-track" aria-hidden="true">
          <span className="fin-fill" style={{ width: `${filled}%` }} />
          {mark !== null && <span className="fin-mark" style={{ left: `${mark}%` }}><em>{labels.breakEvenMark}</em></span>}
        </div>
        <p className="fin-track-label" aria-hidden="true">{labels.sold}: {num.format(units)}</p>
        <p className="fin-calc-note">{labels.note}</p>
      </div>
    </div>
  );
}
