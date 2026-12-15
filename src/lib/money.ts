// The sums behind the Finance page's money desk. Plain functions, no React, so they're easy to
// test (tests/money.test.ts) and the page only ships the little it needs.

/** A typed number, Bangla digits included; anything unreadable counts as 0. */
export function toNumber(text: string): number {
  const ascii = text.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/[^\d.]/g, "");
  const n = Number.parseFloat(ascii);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

/** A month's sales, costs and profit for one product line. */
export function profit(cost: number, price: number, units: number, fixed: number) {
  const perItem = price - cost;
  const sales = price * units;
  const goods = cost * units;
  const monthly = sales - goods - fixed;
  return {
    perItem,
    margin: price > 0 ? (perItem / price) * 100 : 0,
    sales,
    goods,
    fixed,
    monthly,
    /** Items a month to cover the fixed costs; null when each sale loses money. */
    breakEven: perItem > 0 ? Math.ceil(fixed / perItem) : null,
  };
}

/** Equal monthly instalment (EMI) for a loan: the standard reducing-balance formula. */
export function emi(amount: number, yearlyRate: number, months: number): number {
  if (amount <= 0 || months <= 0) return 0;
  const r = yearlyRate / 12 / 100;
  if (r === 0) return amount / months;
  const grow = (1 + r) ** months;
  return (amount * r * grow) / (grow - 1);
}

/** A loan's instalment, totals and what's still owed at the end of each year. */
export function loan(amount: number, yearlyRate: number, months: number) {
  const monthly = emi(amount, yearlyRate, months);
  const totalPaid = monthly * months;
  const r = yearlyRate / 12 / 100;
  const owedAfter = (m: number) => {
    if (r === 0) return Math.max(amount - monthly * m, 0);
    const grow = (1 + r) ** m;
    return Math.max(amount * grow - (monthly * (grow - 1)) / r, 0);
  };
  const years = Math.ceil(months / 12);
  return {
    monthly,
    totalPaid,
    interest: Math.max(totalPaid - amount, 0),
    owedByYear: Array.from({ length: years }, (_, i) => owedAfter(Math.min((i + 1) * 12, months))),
  };
}

/** Saving the same amount every month at a yearly profit rate, added monthly. */
export function savings(perMonth: number, yearlyRate: number, years: number) {
  const r = yearlyRate / 12 / 100;
  const valueAfter = (m: number) => (r === 0 ? perMonth * m : perMonth * (((1 + r) ** m - 1) / r) * (1 + r));
  const months = Math.round(years * 12);
  const total = valueAfter(months);
  const deposited = perMonth * months;
  return {
    total,
    deposited,
    earned: Math.max(total - deposited, 0),
    byYear: Array.from({ length: Math.ceil(years) }, (_, i) => {
      const m = Math.min((i + 1) * 12, months);
      return { deposited: perMonth * m, value: valueAfter(m) };
    }),
  };
}
