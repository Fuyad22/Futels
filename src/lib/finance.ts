// Futels Finance: money planning for small businesses now (consultancy), software tools later.
// Bangla for every line is in i18n-bn.ts.

export const FINANCE_INQUIRY_HREF = "/contact?topic=finance";

export type FinanceItem = { slug: string; name: string; summary: string; includes: string[] };

/** Planning help, available now. */
export const FINANCE_CONSULTING: FinanceItem[] = [
  {
    slug: "budget",
    name: "Budget and business plan",
    summary: "A yearly budget and a business plan you can show a bank or an investor.",
    includes: ["Income and cost forecast", "When you’ll break even", "Plan for a loan or investment"],
  },
  {
    slug: "cash-flow",
    name: "Cash flow planning",
    summary: "Know weeks ahead when money comes in and when it goes out, so you’re never caught short.",
    includes: ["Month-by-month cash flow sheet", "A plan for bills and due dates", "Early warning before money runs low"],
  },
  {
    slug: "pricing",
    name: "Pricing and costing",
    summary: "Find out what each product or service really costs you, and set prices that leave a profit.",
    includes: ["Cost of each item or service", "Profit on each sale", "A review of your price list"],
  },
  {
    slug: "bookkeeping",
    name: "Bookkeeping setup",
    summary: "A simple way to record sales, expenses and dues, in a notebook, Excel or software.",
    includes: ["Clear categories for your money", "A monthly report you can read", "Training for you and your staff"],
  },
];

/** Software tools: being planned, plus custom tools built on request. */
export const FINANCE_TOOLS: (FinanceItem & { soon: boolean })[] = [
  {
    slug: "invoices",
    name: "Invoices and payments",
    summary: "Send invoices and get paid by card, bKash or Nagad through SSLCommerz. Your money never sits with Futels.",
    includes: ["Invoice in a minute", "Pay by card, bKash or Nagad", "See who has paid"],
    soon: true,
  },
  {
    slug: "dues",
    name: "Expenses and dues",
    summary: "Record every expense and see who still owes you, with reminders when payments are late.",
    includes: ["Expenses by category", "Dues list with reminders", "Monthly summary"],
    soon: true,
  },
  {
    slug: "dashboard",
    name: "Cash flow dashboard",
    summary: "Money in, money out and what’s left, on one screen, updated as you go.",
    includes: ["This month at a glance", "Compare with last month", "Works on any phone"],
    soon: true,
  },
  {
    slug: "custom",
    name: "Custom finance tools",
    summary: "Need something specific, like a loan register, payroll sheet or stock valuation? Futels Developer builds it for you.",
    includes: ["Made for how you work", "Cost and time agreed before we start", "Your data stays yours"],
    soon: false,
  },
];

export const FINANCE_STEPS = [
  { title: "Tell us about your business", body: "What you sell, how money comes in and goes out, and what worries you most." },
  { title: "We look at your numbers", body: "We study your figures and come back with a written plan, and a quote for any extra work." },
  { title: "Put the plan to work", body: "We set up the sheets or software and show your team how to use them." },
];
