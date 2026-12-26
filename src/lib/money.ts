// The sums behind the Finance page's coin tray. Plain functions, no React, so they're easy to
// test (tests/money.test.ts) and the page only ships the little it needs. What the page says about
// the results is in money-tray.ts.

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

/** Shares of a hundred in whole numbers that always add up to 100: everyone gets their whole part, and
 * the ones left over go to whoever was cut the most. All zero when there is nothing to share. */
export function outOfHundred(parts: number[]): number[] {
  const real = parts.map((part) => (Number.isFinite(part) && part > 0 ? part : 0));
  const total = real.reduce((a, b) => a + b, 0);
  if (total <= 0) return real.map(() => 0);
  const exact = real.map((part) => (part / total) * 100);
  const whole = exact.map(Math.floor);
  const left = 100 - whole.reduce((a, b) => a + b, 0);
  const cut = exact.map((share, i) => ({ i, by: share - whole[i] })).sort((a, b) => b.by - a.by);
  for (const { i } of cut.slice(0, left)) whole[i]++;
  return whole;
}

/** The stops of a slider from min to max: every whole number up to a hundred, then steps that grow with the
 * number (5, 10, 50, 100…), so ৳60 and ৳6,00,000 are both easy to reach on one line. */
export function stops(min: number, max: number): number[] {
  const all: number[] = [];
  for (let n = min; n < max; ) {
    all.push(n);
    const step = 10 ** Math.max(Math.floor(Math.log10(n)) - 1, 0);
    n += n >= 100 && n < step * 20 ? step / 2 : step;
  }
  return [...all, max];
}

/** The place of the stop closest to a number. */
export function nearest(all: number[], n: number): number {
  let best = 0;
  for (let i = 1; i < all.length; i++) if (Math.abs(all[i] - n) < Math.abs(all[best] - n)) best = i;
  return best;
}
