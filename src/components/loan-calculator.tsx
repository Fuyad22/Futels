"use client";

import { useState } from "react";
import type { Lang } from "@/lib/i18n-paths";

/** The loan calculator's text, translated on the server (components/pages/finance.tsx). */
export type LoanLabels = {
  example: string;
  amount: string;
  rate: string;
  rateHint: string;
  months: string;
  monthly: string;
  totalInterest: string;
  totalPaid: string;
  loan: string;
  interest: string;
  summary: string; // "{monthly} a month for {months} months"
};

const FIELDS = ["amount", "rate", "months"] as const;
type Field = (typeof FIELDS)[number];
const START: Record<Field, string> = { amount: "500000", rate: "14", months: "36" };

// Bangla digits typed on a Bangla keyboard count too.
const toNumber = (text: string) => {
  const ascii = text.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/[^\d.]/g, "");
  const n = Number.parseFloat(ascii);
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

/** Equal monthly instalment (EMI) for a loan: the standard reducing-balance formula. */
export function emi(amount: number, yearlyRate: number, months: number) {
  if (amount <= 0 || months <= 0) return 0;
  const r = yearlyRate / 12 / 100;
  if (r === 0) return amount / months;
  const grow = (1 + r) ** months;
  return (amount * r * grow) / (grow - 1);
}

/** "How much will I pay each month?": amount, yearly interest and months in; the instalment out. */
export function LoanCalculator({ lang, labels }: { lang: Lang; labels: LoanLabels }) {
  const [values, setValues] = useState(START);
  const num = new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-IN", { maximumFractionDigits: 0 });
  const taka = (n: number) => `৳${num.format(Math.round(n))}`;

  const amount = toNumber(values.amount);
  const rate = Math.min(toNumber(values.rate), 100);
  const months = Math.min(Math.round(toNumber(values.months)), 600);
  const monthly = emi(amount, rate, months);
  const totalPaid = monthly * months;
  const interest = Math.max(totalPaid - amount, 0);
  const loanShare = totalPaid > 0 ? (amount / totalPaid) * 100 : 100;

  const label: Record<Field, string> = { amount: labels.amount, rate: labels.rate, months: labels.months };
  return (
    <div className="fin-calc fin-loan">
      <div className="fin-calc-inputs">
        <span className="fw-demo-tag fin-tag">{labels.example}</span>
        {FIELDS.map((field) => (
          <label key={field} className="fin-field">
            <span>{label[field]}</span>
            <span className="fin-input">
              {field === "amount" && <i aria-hidden="true">৳</i>}
              <input
                inputMode={field === "rate" ? "decimal" : "numeric"}
                value={values[field]}
                onChange={(event) => setValues((v) => ({ ...v, [field]: event.target.value.slice(0, 12) }))}
                aria-describedby={field === "rate" ? "fin-rate-hint" : undefined}
              />
              {field === "rate" && <i aria-hidden="true">%</i>}
            </span>
            {field === "rate" && <small id="fin-rate-hint">{labels.rateHint}</small>}
          </label>
        ))}
      </div>

      <div className="fin-calc-result" aria-live="polite">
        <p className="fin-verdict">
          {labels.summary.replace("{monthly}", taka(monthly)).replace("{months}", num.format(months))}
        </p>
        <dl className="fin-stats">
          <div className="fin-stat-big"><dt>{labels.monthly}</dt><dd>{taka(monthly)}</dd></div>
          <div><dt>{labels.totalInterest}</dt><dd>{taka(interest)}</dd></div>
          <div><dt>{labels.totalPaid}</dt><dd>{taka(totalPaid)}</dd></div>
        </dl>
        <div className="fin-split" aria-hidden="true">
          <span className="fin-split-loan" style={{ width: `${loanShare}%` }} />
          <span className="fin-split-int" />
        </div>
        <p className="fin-legend fin-split-legend" aria-hidden="true">
          <span><i className="fin-key fin-key-in" />{labels.loan}</span>
          <span><i className="fin-key fin-key-out" />{labels.interest}</span>
        </p>
      </div>
    </div>
  );
}
