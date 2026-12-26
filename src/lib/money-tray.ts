// What the coin tray on /finance says (src/components/money-tray.tsx): from the numbers in the boxes to a
// hundred coins and the words around them, in Bangla and English. The sums themselves are in money.ts.
import type { Lang } from "@/lib/i18n-paths";
import { loan, outOfHundred, profit, savings, stops } from "@/lib/money";

export type Text = { en: string; bn: string };

export const TABS = ["profit", "loan", "savings"] as const;
export type Tab = (typeof TABS)[number];
export const TAB_NAMES: Record<Tab, Text> = {
  profit: { en: "Profit", bn: "লাভ" },
  loan: { en: "Loan instalment", bn: "লোনের কিস্তি" },
  savings: { en: "Savings", bn: "সঞ্চয়" },
};

// ───────────────────────────────────────────── the boxes

export type Field = {
  key: string;
  label: Text;
  before?: "৳";
  after?: Text;
  /** Where the slider can stop. A typed number may be anything up to `most`. */
  stops: number[];
  start: number;
  most: number;
};

const EVERY = (from: number, to: number, step: number) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);
const PERCENT: Text = { en: "%", bn: "%" };

export const FIELDS: Record<Tab, Field[]> = {
  profit: [
    { key: "cost", label: { en: "Cost of one item", bn: "একটা পণ্যের খরচ" }, before: "৳", stops: stops(1, 50_000), start: 60, most: 10_000_000 },
    { key: "price", label: { en: "You sell it for", bn: "বিক্রির দাম" }, before: "৳", stops: stops(1, 50_000), start: 100, most: 10_000_000 },
    { key: "units", label: { en: "Sold a month", bn: "মাসে কয়টা বিক্রি" }, stops: stops(1, 20_000), start: 500, most: 1_000_000 },
    { key: "fixed", label: { en: "Fixed costs a month", bn: "মাসের বাঁধা খরচ" }, before: "৳", stops: stops(500, 2_000_000), start: 12_000, most: 99_999_999 },
  ],
  loan: [
    { key: "amount", label: { en: "Loan amount", bn: "লোনের পরিমাণ" }, before: "৳", stops: stops(10_000, 10_000_000), start: 500_000, most: 1_000_000_000 },
    { key: "rate", label: { en: "Interest a year", bn: "বছরে সুদের হার" }, after: PERCENT, stops: EVERY(0, 30, 0.25), start: 14, most: 60 },
    {
      key: "months", label: { en: "Paid back in", bn: "কত মাসে শোধ" }, after: { en: "months", bn: "মাস" },
      stops: [3, 6, 9, 12, 18, 24, 30, 36, 42, 48, 54, 60, 72, 84, 96, 108, 120, 144, 180, 240], start: 36, most: 360,
    },
  ],
  savings: [
    { key: "perMonth", label: { en: "Saved each month", bn: "প্রতি মাসে জমা" }, before: "৳", stops: stops(100, 200_000), start: 2_000, most: 10_000_000 },
    { key: "rate", label: { en: "Profit rate a year", bn: "বছরে মুনাফার হার" }, after: PERCENT, stops: EVERY(0, 15, 0.25), start: 8, most: 30 },
    { key: "years", label: { en: "For how long", bn: "কত বছর ধরে" }, after: { en: "years", bn: "বছর" }, stops: EVERY(1, 30, 1), start: 5, most: 40 },
  ],
};

/** The line under the boxes: what a word means, or who to ask. */
export const TIPS: Record<Tab, Text> = {
  profit: { en: "Fixed costs are what you pay even if you sell nothing: rent, salaries, electricity.", bn: "বাঁধা খরচ মানে কিছু বিক্রি না হলেও যা দিতেই হয়: ভাড়া, বেতন, বিদ্যুৎ।" },
  loan: { en: "Ask your bank for its rate. Small business loans usually cost more than the policy rate further down.", bn: "সুদের হারটা আপনার ব্যাংকের কাছে জেনে নিন। ছোট ব্যবসার লোনে সুদ সাধারণত নিচের পলিসি রেটের চেয়ে বেশি হয়।" },
  savings: { en: "Ask your bank or scheme for its rate.", bn: "মুনাফার হারটা আপনার ব্যাংক বা সঞ্চয় স্কিমের কাছে জেনে নিন।" },
};

export type Values = Record<string, number>;
export const startValues = (tab: Tab): Values => Object.fromEntries(FIELDS[tab].map((f) => [f.key, f.start]));

// ───────────────────────────────────────────── what comes out

/** Copper goes out, steel is the part that doesn't change (fixed costs, the loan itself, what you put in), gold is yours. */
export type Metal = "copper" | "steel" | "gold";
export type Place = Metal | "none";

export type Group = {
  metal: Place;
  /** How many of the hundred places it takes. */
  coins: number;
  share: string;
  name: string;
  amount: string;
};

export type Reading = {
  /** The big line. {n} is the number that counts up or down to `n`. */
  main: string;
  n: number;
  small: string;
  groups: Group[];
  note: string;
  /** One change worth trying, and the box it changes. */
  idea?: { text: string; set: Values };
  /** Year by year, when there is more than one year. */
  years?: { title: string; head: string[]; rows: string[][] };
};

/** Numbers the way Bangladesh writes them: 5,00,000 and ৫,০০,০০০. */
export function numbers(lang: Lang) {
  const whole = new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-IN", { maximumFractionDigits: 0 });
  const part = new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-IN", { maximumFractionDigits: 2 });
  const num = (n: number) => whole.format(Math.round(n) || 0);
  return { num, exact: (n: number) => part.format(n), taka: (n: number) => (lang === "bn" ? `${num(n)} টাকা` : `৳${num(n)}`) };
}

/** The hundred places of the tray, in order. Whatever the groups don't fill stays empty. */
export function placesOf(groups: Group[]): Place[] {
  const filled = groups.flatMap((g) => Array<Place>(g.coins).fill(g.metal));
  return Array.from({ length: 100 }, (_, i) => filled[i] ?? "none");
}

const roundUp = (n: number) => {
  const step = 10 ** Math.max(Math.floor(Math.log10(n)) - 2, 0);
  return Math.ceil(n / step - 1e-9) * step;
};

// ---------- profit

export function readProfit(v: Values, lang: Lang): Reading {
  const bn = lang === "bn";
  const { num, taka } = numbers(lang);
  const { cost, price, units, fixed } = v;
  const { sales, goods, monthly, perItem, breakEven } = profit(cost, price, units, fixed);
  const month = (n: number) => (bn ? `মাসে ${taka(n)}` : `${taka(n)} a month`);
  const share = (coins: number) => (coins > 0 ? taka(coins) : bn ? "১ টাকার কম" : "Under ৳1");

  if (sales <= 0) {
    return {
      main: bn ? "এখনো বিক্রি নেই" : "Nothing sold yet", n: 0, groups: [],
      small: fixed > 0 ? (bn ? `তবু মাসে বাঁধা খরচ ${taka(fixed)}।` : `Your fixed costs are still ${taka(fixed)} a month.`) : bn ? "দাম আর মাসে কয়টা বিক্রি হয়, লিখুন।" : "Put in a price and how many you sell.",
      note: fixed > 0 && perItem > 0 ? (bn ? `প্রতিটি বিক্রিতে থাকবে ${taka(perItem)}। বাঁধা খরচ তুলতে মাসে ${num(breakEven!)}টি বেচতে হবে।` : `You’d make ${taka(perItem)} on each item, so ${num(breakEven!)} a month would pay the fixed costs.`) : "",
    };
  }

  const groups: Group[] = [];
  const names = { goods: bn ? "পণ্যের খরচ" : "Goods", fixed: bn ? "বাঁধা খরচ" : "Fixed costs" };
  let answer: Pick<Reading, "main" | "n" | "small">;
  let note: string;

  if (monthly > -0.5) {
    const nothing = monthly < 0.5;
    const [g, f, mine] = outOfHundred([goods, fixed, nothing ? 0 : monthly]);
    if (goods > 0) groups.push({ metal: "copper", coins: g, share: share(g), name: names.goods, amount: month(goods) });
    if (fixed > 0) groups.push({ metal: "steel", coins: f, share: share(f), name: names.fixed, amount: month(fixed) });
    groups.push({ metal: "gold", coins: mine, share: nothing ? taka(0) : share(mine), name: bn ? "আপনার লাভ" : "Yours", amount: month(monthly) });
    answer = nothing
      ? { main: bn ? "কিছুই থাকে না" : "You keep nothing", n: 0, small: bn ? "বিক্রির টাকায় শুধু খরচটুকু ওঠে।" : "Your sales just cover your costs." }
      : {
        main: mine > 0 ? (bn ? "থাকে {n} টাকা" : "You keep ৳{n}") : bn ? "থাকে ১ টাকারও কম" : "You keep less than ৳1",
        n: mine,
        small: bn ? `প্রতি ১০০ টাকা বিক্রিতে। মাসে লাভ ${taka(monthly)}।` : `out of every ৳100 you sell. That’s ${taka(monthly)} profit a month.`,
      };
    note = bn ? `প্রতিটি বিক্রিতে থাকে ${taka(perItem)}।` : `You make ${taka(perItem)} on each item.`;
    if (fixed > 0 && breakEven) {
      note += bn ? ` মাসের প্রথম ${num(breakEven)}টিতে বাঁধা খরচ ওঠে, এরপর থেকে লাভ।` : ` The first ${num(breakEven)} you sell in a month pay the fixed costs. After that, it’s profit.`;
    }
  } else {
    // A loss: the whole hundred goes out and still isn't enough, so nothing in the tray is gold.
    const short = (-monthly / sales) * 100;
    const g = Math.min(Math.round((goods / sales) * 100), 100);
    const paid = sales - goods; // what is left for the fixed costs
    const of = (a: number, b: number) => (bn ? `মাসে ${num(b)} টাকার ${num(a)}` : `${taka(a)} of ${taka(b)}`);
    if (goods > 0) groups.push({ metal: "copper", coins: g, share: share(g), name: names.goods, amount: paid < 0 ? of(sales, goods) : month(goods) });
    if (paid > 0) groups.push({ metal: "steel", coins: 100 - g, share: share(100 - g), name: names.fixed, amount: of(paid, fixed) });
    groups.push({
      metal: "none", coins: 0, share: short < 0.5 ? (bn ? "১ টাকার কম" : "Under ৳1") : taka(short),
      name: bn ? "পকেট থেকে" : "Out of pocket", amount: month(-monthly),
    });
    answer = short > 100
      ? { main: bn ? "মাসে ক্ষতি {n} টাকা" : "You lose ৳{n} a month", n: -monthly, small: bn ? "বিক্রির টাকায় খরচ ওঠে না।" : "Your sales don’t cover your costs yet." }
      : {
        main: short < 0.5 ? (bn ? "ক্ষতি ১ টাকার কম" : "You lose less than ৳1") : bn ? "ক্ষতি হয় {n} টাকা" : "You lose ৳{n}",
        n: short,
        small: bn ? `প্রতি ১০০ টাকা বিক্রিতে। মাসে ক্ষতি ${taka(-monthly)}।` : `on every ৳100 you sell. That’s ${taka(-monthly)} a month.`,
      };
    note = perItem > 0
      ? bn
        ? `প্রতিটি বিক্রিতে থাকে ${taka(perItem)}, কিন্তু বাঁধা খরচ তুলতে মাসে ${num(breakEven!)}টি বেচতে হবে। এখন বেচেন ${num(units)}টি।`
        : `You make ${taka(perItem)} on each item, but it takes ${num(breakEven!)} a month to pay the fixed costs. You sell ${num(units)} now.`
      : perItem === 0
        ? bn ? "যত খরচ, তত দামেই বেচছেন। তাই বাঁধা খরচের জন্য কিছু থাকে না।" : "You sell each item for exactly what it costs you, so nothing is left for the fixed costs."
        : bn ? "প্রতিটি পণ্যে দামের চেয়ে খরচ বেশি, তাই বেশি বেচলে ক্ষতিও বাড়ে।" : "Each item costs you more than you sell it for, so selling more only loses more.";
  }

  // One step up from here: 20 instead of 16, or 10 when there is less than that.
  const kept = Math.max((monthly / sales) * 100, 0);
  const goal = kept < 8 ? 10 : Math.ceil((kept + 3) / 5) * 5;
  const real = cost + fixed / units; // what one item costs once it carries its part of the fixed costs
  let idea: Reading["idea"];
  if (goal <= 60 && real > 0) {
    const better = roundUp(real / (1 - goal / 100));
    const keep = outOfHundred([goods, fixed, better * units - goods - fixed])[2];
    if (better > price && better <= price * 3) {
      idea = {
        set: { price: better },
        text: bn
          ? `দাম ${taka(better)} করলে, আর বিক্রি ${num(units)}টিই থাকলে, প্রতি ১০০ টাকায় থাকবে ${taka(keep)}।`
          : `Sell it at ${taka(better)} and, if you still sell ${num(units)}, you keep ${taka(keep)} of every ৳100.`,
      };
    }
  }
  return { ...answer, groups, note, idea };
}

// ---------- loan

export function readLoan(v: Values, lang: Lang): Reading {
  const bn = lang === "bn";
  const { num, taka } = numbers(lang);
  const amount = v.amount;
  const months = Math.round(v.months);
  if (amount <= 0 || months <= 0) {
    return { main: bn ? "কত টাকার লোন?" : "How big is the loan?", n: 0, small: bn ? "পরিমাণ আর কত মাসে শোধ করবেন, লিখুন।" : "Put in the amount and how long you’ll take.", groups: [], note: "" };
  }
  const { monthly, totalPaid, interest, owedByYear } = loan(amount, v.rate, months);
  const costs = interest > 0.5;
  const [own, extra] = outOfHundred([amount, costs ? interest : 0]);
  const sooner = months > 12 ? Math.max(months - 12, 12) : months > 6 ? 6 : 0;
  const quick = sooner ? loan(amount, v.rate, sooner) : null;
  return {
    main: bn ? "মাসে {n} টাকা" : "৳{n} a month",
    n: monthly,
    small: costs
      ? bn ? `${num(months)} মাস ধরে। প্রতি ১০০ টাকা শোধে সুদ ${extra > 0 ? taka(extra) : "১ টাকার কম"}।` : `for ${num(months)} months. Out of every ৳100 you pay back, ${extra > 0 ? taka(extra) : "less than ৳1"} is interest.`
      : bn ? `${num(months)} মাস ধরে, কোনো সুদ ছাড়া।` : `for ${num(months)} months, with no interest.`,
    groups: [
      { metal: "steel", coins: own, share: taka(own), name: bn ? "আসল টাকা" : "The loan itself", amount: taka(amount) },
      ...(costs ? [{ metal: "copper" as const, coins: extra, share: extra > 0 ? taka(extra) : bn ? "১ টাকার কম" : "Under ৳1", name: bn ? "সুদ" : "Interest", amount: taka(interest) }] : []),
    ],
    note: bn ? `সব মিলিয়ে শোধ করবেন ${taka(totalPaid)}।` : `You pay back ${taka(totalPaid)} in all.`,
    idea: quick && interest - quick.interest >= 1
      ? {
        set: { months: sooner },
        text: bn
          ? `${num(sooner)} মাসে শোধ করলে কিস্তি ${taka(quick.monthly - monthly)} বাড়বে, কিন্তু সুদ বাঁচবে ${taka(interest - quick.interest)}।`
          : `Pay it back in ${num(sooner)} months: each month is ${taka(quick.monthly - monthly)} more, but you save ${taka(interest - quick.interest)} in interest.`,
      }
      : undefined,
    years: owedByYear.length > 1
      ? {
        title: bn ? "প্রতি বছর শেষে কত বাকি থাকবে" : "What you still owe, year by year",
        head: bn ? ["বছর শেষে", "বাকি থাকবে"] : ["End of year", "Still owed"],
        rows: owedByYear.map((owed, i) => [num(i + 1), taka(owed)]),
      }
      : undefined,
  };
}

// ---------- savings

export function readSavings(v: Values, lang: Lang): Reading {
  const bn = lang === "bn";
  const { num, exact, taka } = numbers(lang);
  const { perMonth, rate, years } = v;
  if (perMonth <= 0 || years <= 0) {
    return { main: bn ? "মাসে কত রাখবেন?" : "How much each month?", n: 0, small: bn ? "মাসে কত জমাবেন আর কত বছর, লিখুন।" : "Put in what you can save and for how long.", groups: [], note: "" };
  }
  const { total, deposited, earned, byYear } = savings(perMonth, rate, years);
  const grows = earned > 0.5;
  const [own, extra] = outOfHundred([deposited, grows ? earned : 0]);
  const quarter = perMonth / 4;
  const unit = 10 ** Math.floor(Math.log10(quarter));
  const more = Math.max((quarter >= 5 * unit ? 5 : quarter >= 2 * unit ? 2 : 1) * unit, 1);
  return {
    main: bn ? "জমবে {n} টাকা" : "You’d have ৳{n}",
    n: total,
    small: grows
      ? bn ? `${exact(years)} বছরে। প্রতি ১০০ টাকায় মুনাফা ${extra > 0 ? taka(extra) : "১ টাকার কম"}।` : `after ${exact(years)} ${years === 1 ? "year" : "years"}. Out of every ৳100, ${extra > 0 ? taka(extra) : "less than ৳1"} is profit.`
      : bn ? `${exact(years)} বছরে, কোনো মুনাফা ছাড়া।` : `after ${exact(years)} ${years === 1 ? "year" : "years"}, with no profit added.`,
    groups: [
      { metal: "steel", coins: own, share: taka(own), name: bn ? "আপনার জমা" : "You put in", amount: taka(deposited) },
      ...(grows ? [{ metal: "gold" as const, coins: extra, share: extra > 0 ? taka(extra) : bn ? "১ টাকার কম" : "Under ৳1", name: bn ? "মুনাফা" : "Profit", amount: taka(earned) }] : []),
    ],
    note: bn ? "ব্যাংক বা সঞ্চয় স্কিম মুনাফা থেকে কর আর ফি কেটে নেয়, তাই হাতে একটু কম আসবে।" : "Banks and savings schemes take tax and fees out of the profit, so you’ll get a little less.",
    idea: {
      set: { perMonth: perMonth + more },
      text: bn ? `মাসে আরও ${taka(more)} রাখলে জমবে ${taka(savings(perMonth + more, rate, years).total)}।` : `Put in ${taka(more)} more a month and you’d have ${taka(savings(perMonth + more, rate, years).total)}.`,
    },
    years: byYear.length > 1
      ? {
        title: bn ? "বছরে বছরে কত জমবে" : "How it grows, year by year",
        head: bn ? ["বছর শেষে", "আপনার জমা", "মুনাফাসহ"] : ["End of year", "You put in", "With profit"],
        rows: byYear.map((y, i) => [num(i + 1), taka(y.deposited), taka(y.value)]),
      }
      : undefined,
  };
}

export const READ: Record<Tab, (v: Values, lang: Lang) => Reading> = { profit: readProfit, loan: readLoan, savings: readSavings };
