// Futels Security monitoring plans: a monthly subscription that keeps watching a site after the free check.
//
// Prices are in Taka per month and are ONE place to change. They are placeholders until the owner sets them.
// Checkout stays off (same switch as the Store, see PAYMENTS_LIVE in store.ts): until online payment works, a plan's
// button is "Ask to start" and goes to the contact form, so nobody is shown a Subscribe button that can't take money.
// The monitoring itself is not built yet, so the page says "Early access" and promises only what is listed here.
import { manualPaymentsOn } from "./payments-config";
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
export function planAction(plan: SecurityPlan, lang: "en" | "bn" = "en"): { label: Bilingual; href: string } {
  // Manual bKash payments (payments-config.ts): Subscribe opens the pay page.
  if (manualPaymentsOn()) {
    return { label: { en: "Subscribe", bn: "সাবস্ক্রাইব করুন" }, href: `/pay?item=security-${plan.id}${lang === "bn" ? "&lang=bn" : ""}` };
  }
  if (PAYMENTS_LIVE) return { label: { en: "Subscribe", bn: "সাবস্ক্রাইব করুন" }, href: `/contact?topic=security&plan=${plan.id}` };
  return { label: { en: "Ask to start", bn: "শুরু করতে জানান" }, href: `/contact?topic=security&plan=${plan.id}` };
}
