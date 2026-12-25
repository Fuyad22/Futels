// Futels Security monitoring plans: a monthly subscription that keeps watching a site after the free check.
//
// Prices are in Taka per month and are ONE place to change. They are placeholders until the owner sets them.
// Checkout stays off (same switch as the Store, see PAYMENTS_LIVE in store.ts): until online payment works, a plan's
// button is "Ask to start" and goes to the contact form, so nobody is shown a Subscribe button that can't take money.
// The checks and the alert emails run from lib/site-watch-run.ts (customers are added in /admin/security). Still by
// hand: the monthly report and Guard's monthly fix. So the page says "Early access".
import type { Lang } from "./i18n-paths";
import { PAYMENTS_LIVE, type Bilingual } from "./store";

export type SecurityPlan = {
  id: "watch" | "guard";
  name: Bilingual;
  priceBdt: number;
  sites: number;
  /** Short points, only what the plan will really do. */
  points: Bilingual[];
};

export const SECURITY_PLANS: SecurityPlan[] = [
  {
    id: "watch",
    name: { en: "Watch", bn: "ওয়াচ" },
    priceBdt: 500,
    sites: 1,
    points: [
      { en: "The full website check every week", bn: "প্রতি সপ্তাহে পুরো ওয়েবসাইট চেক" },
      { en: "Email when something gets worse, or a certificate is about to expire", bn: "কিছু খারাপ হলে বা সার্টিফিকেট শেষ হওয়ার আগে ইমেইল" },
      { en: "A short monthly report in plain words", bn: "সহজ ভাষায় ছোট মাসিক রিপোর্ট" },
    ],
  },
  {
    id: "guard",
    name: { en: "Guard", bn: "গার্ড" },
    priceBdt: 1500,
    sites: 3,
    points: [
      { en: "Everything in Watch, checked every day", bn: "ওয়াচের সবকিছু, প্রতিদিন চেক" },
      { en: "Email records (SPF, DMARC) watched too", bn: "ইমেইল রেকর্ড (SPF, DMARC) ও নজরে থাকে" },
      { en: "One fix a month, done by us", bn: "প্রতি মাসে একটা সমস্যা আমরাই ঠিক করে দিই" },
    ],
  },
];

/** What a plan's button does. Until payments are live it asks, rather than sells. */
export function planAction(plan: SecurityPlan): { label: Bilingual; href: string } {
  if (PAYMENTS_LIVE) return { label: { en: "Subscribe", bn: "সাবস্ক্রাইব করুন" }, href: `/contact?topic=security&plan=${plan.id}` };
  return { label: { en: "Ask to start", bn: "শুরু করতে জানান" }, href: `/contact?topic=security&plan=${plan.id}` };
}

/** The first line of a contact message that starts on the Security page: /contact?topic=security&plan=watch or &site=yourshop.com. */
export function securityLine(plan: unknown, site: unknown, lang: Lang): string | undefined {
  const bn = lang === "bn";
  const picked = SECURITY_PLANS.find((p) => p.id === plan);
  const host = typeof site === "string" && site.length <= 253 && /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,61}[a-z0-9]$/i.test(site) ? site.toLowerCase() : "";
  const lines = [
    picked && (bn ? `আমি ${picked.name.bn} প্ল্যানটা শুরু করতে চাই।` : `I’d like to start the ${picked.name.en} plan.`),
    host && (bn ? `আমার ওয়েবসাইট: ${host}` : `My website: ${host}`),
  ].filter(Boolean);
  return lines.length ? lines.join("\n") : undefined;
}
