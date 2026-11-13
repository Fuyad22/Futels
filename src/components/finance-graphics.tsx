import type { CSSProperties } from "react";

// Pictures for the Futels Finance page. Plain SVG + CSS keyframes (marketing.css, "fin-"):
// no JavaScript, they play once when the page opens and stand still for people who prefer
// reduced motion. Anything that looks like data is marked "Example": these aren't real numbers.

export type ChartWords = {
  example: string;
  title: string;
  moneyIn: string;
  moneyOut: string;
  balance: string;
  months: string[];
  profit: string;
  profitValue: string;
};

const IN = [42, 55, 48, 63, 58, 72];
const OUT = [35, 40, 44, 46, 49, 51];
// What's left at the end of each month, added up: 7, 22, 26, 43, 52, 73 (thousand Taka).
const BALANCE = IN.map((_, i) => IN.slice(0, i + 1).reduce((sum, v, j) => sum + v - OUT[j], 0));
const MAX = 80;
const H = 120; // bar area height
const TOP = 16;
const LEFT = 18;
const STEP = 48;

/** A six-month cash flow chart that builds itself: money in and out as bars, the balance as a line. */
export function CashFlowChart({ w }: { w: ChartWords }) {
  const y = (v: number) => TOP + H - (v / MAX) * H;
  const balance = BALANCE;
  const balMax = Math.max(...balance);
  const points = balance.map((b, i) => `${LEFT + i * STEP + 15},${TOP + H - 8 - (b / balMax) * (H - 30)}`).join(" ");
  return (
    <figure className="fin-chart" aria-hidden="true">
      <div className="fin-chart-head">
        <span className="fin-chart-title">{w.title}</span>
        <span className="fw-demo-tag fin-tag">{w.example}</span>
      </div>
      <svg viewBox="0 0 300 160" className="fin-chart-svg">
        {[0, 1, 2, 3].map((g) => (
          <line key={g} x1={LEFT - 6} x2={292} y1={TOP + (H / 3) * g} y2={TOP + (H / 3) * g} className="fin-grid" />
        ))}
        {IN.map((v, i) => (
          <g key={i} style={{ "--i": i } as CSSProperties}>
            <rect className="fin-bar fin-bar-in" x={LEFT + i * STEP} y={y(v)} width="13" height={TOP + H - y(v)} rx="3" />
            <rect className="fin-bar fin-bar-out" x={LEFT + i * STEP + 16} y={y(OUT[i])} width="13" height={TOP + H - y(OUT[i])} rx="3" />
            <text x={LEFT + i * STEP + 14.5} y={TOP + H + 16} className="fin-month">{w.months[i]}</text>
          </g>
        ))}
        <polyline points={points} className="fin-line" pathLength={1} />
        {balance.map((b, i) => (
          <circle key={i} cx={LEFT + i * STEP + 15} cy={TOP + H - 8 - (b / balMax) * (H - 30)} r="3.2" className="fin-dot" style={{ "--i": i } as CSSProperties} />
        ))}
      </svg>
      <div className="fin-legend">
        <span><i className="fin-key fin-key-in" />{w.moneyIn}</span>
        <span><i className="fin-key fin-key-out" />{w.moneyOut}</span>
        <span><i className="fin-key fin-key-line" />{w.balance}</span>
      </div>
      <div className="fin-chip">
        <span>{w.profit}</span>
        <b>{w.profitValue}</b>
      </div>
    </figure>
  );
}

const ICONS: Record<string, React.ReactNode> = {
  budget: <path d="M5 4h11l3 3v13H5zM9 12h6M9 16h6M9 8h3" />,
  "cash-flow": <path d="M4 17l5-5 4 3 7-8M15 7h5v5" />,
  pricing: <path d="M3 12l9-9h7v7l-9 9zM15.5 7.5h.01" />,
  bookkeeping: <path d="M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12M9 8h6" />,
  invoices: <path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3" />,
  dues: <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2" />,
  dashboard: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  custom: <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z" />,
};

/** The small round icon at the top of each Finance card. */
export function FinanceIcon({ name }: { name: string }) {
  return (
    <span className="fin-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        {ICONS[name]}
      </svg>
    </span>
  );
}
