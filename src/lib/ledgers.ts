// The three sample ledgers and the sample bill on /futels-developer. Plain numbers and sums, no React (tests/developer-page.test.ts).
// The rows are in ledger-rows.json: the handwriting in the pictures is made from the same file (brand/developer-desk/ledger.py).
import ledgers from "@/lib/ledger-rows.json";
import type { Lang } from "@/lib/i18n-paths";

export const LEDGERS = ["sales", "stock", "staff"] as const;
export type Ledger = (typeof LEDGERS)[number];

/** 128700 → "১,২৮,৭০০" or "1,28,700" (Bangladesh counts in lakhs in both languages). */
export const amount = (n: number, lang: Lang) => n.toLocaleString(lang === "bn" ? "bn-BD" : "en-IN");

type Named = { name: string[] };
const pick = (pair: string[], lang: Lang) => pair[lang === "bn" ? 0 : 1];

export const dueOf = (row: { price: number; paid: number }) => row.price - row.paid;
export const leftOf = (row: { before: number; came: number; went: number }) => row.before + row.came - row.went;
export const daysOf = (row: { days: string }) => row.days.split("1").length - 1;
export const payOf = (row: { days: string; rate: number }) => daysOf(row) * row.rate;
export const sum = <T,>(rows: readonly T[], of: (row: T) => number) => rows.reduce((total, row) => total + of(row), 0);
export const nameOf = (row: Named, lang: Lang) => pick(row.name, lang);
export const goodsOf = (row: { goods: string[] }, lang: Lang) => pick(row.goods, lang);
export { ledgers };

// ───────────────────────────────────────────── "write it once": one bill, four places

/** What one bill can sell. Prices and stock follow the sample ledgers (38,000 for 10 sacks is 3,800 a sack). */
export const GOODS = [
  { slug: "rice", name: { en: "Miniket rice", bn: "মিনিকেট চাল" }, unit: { en: "sacks", bn: "বস্তা" }, one: { en: "sack", bn: "বস্তা" }, price: 3800, stock: 25 },
  { slug: "oil", name: { en: "Soybean oil", bn: "সয়াবিন তেল" }, unit: { en: "cartons", bn: "কার্টন" }, one: { en: "carton", bn: "কার্টন" }, price: 3700, stock: 4 },
  { slug: "sugar", name: { en: "Sugar", bn: "চিনি" }, unit: { en: "sacks", bn: "বস্তা" }, one: { en: "sack", bn: "বস্তা" }, price: 6200, stock: 16 },
] as const;

export const BUYERS = [
  { slug: "rahim", name: { en: "Rahim Store", bn: "রহিম স্টোর" }, due: 12000 },
  { slug: "shapla", name: { en: "Shapla Hotel", bn: "শাপলা হোটেল" }, due: 10000 },
  { slug: "nasima", name: { en: "Nasima Begum", bn: "নাসিমা বেগম" }, due: 0 },
] as const;

export type Paid = "all" | "half" | "none";
export const LOW_STOCK = ledgers.stock.low;
export const SOLD_TODAY = sum(ledgers.sales.rows, (r) => r.price);

/** Everything that changes when one bill is saved. */
export function saveBill({ price, stock, due, count, paid }: { price: number; stock: number; due: number; count: number; paid: Paid }) {
  const total = price * count;
  const cash = paid === "all" ? total : paid === "half" ? total / 2 : 0;
  const left = stock - count;
  return { total, cash, left, low: left <= LOW_STOCK, due: due + total - cash, today: SOLD_TODAY + total };
}
