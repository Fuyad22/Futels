// Futels API plans. Keys are paid only (no free tier): a customer asks to buy (contact form), pays by hand
// (bKash or bank, until online payment is live), and an admin makes the key at /admin/api.
//
// Each call uses "units": most calls 1, a website security check 20 (it fetches and reads someone else's site).
// The count resets at midnight Dhaka time. Prices are per month, in taka.

export type PlanId = "starter" | "growth" | "business";

export type Plan = {
  id: PlanId;
  name: string;
  nameBn: string;
  /** Units a day. */
  daily: number;
  /** Calls a second, per key, so one busy loop can't drown everyone else. */
  perSecond: number;
  priceBdt: number;
};

export const API_PLANS: Plan[] = [
  { id: "starter", name: "Starter", nameBn: "স্টার্টার", daily: 2_000, perSecond: 5, priceBdt: 1_500 },
  { id: "growth", name: "Growth", nameBn: "গ্রোথ", daily: 20_000, perSecond: 15, priceBdt: 5_000 },
  { id: "business", name: "Business", nameBn: "বিজনেস", daily: 150_000, perSecond: 40, priceBdt: 15_000 },
];

export const planOf = (id: string): Plan | undefined => API_PLANS.find((plan) => plan.id === id);
export const isPlanId = (id: unknown): id is PlanId => typeof id === "string" && API_PLANS.some((plan) => plan.id === id);

/** What each kind of call costs in units. */
export const COST = { basic: 1, securityScan: 20 } as const;

/** The day a count belongs to, in Dhaka time (UTC+6): "2026-12-18". */
export const usageDay = (at = Date.now()) => new Date(at + 6 * 3600_000).toISOString().slice(0, 10);

/** When the count starts again: the next Dhaka midnight, as Unix seconds. */
export function resetsAt(at = Date.now()): number {
  const dhaka = at + 6 * 3600_000;
  const nextMidnight = Math.floor(dhaka / 86_400_000) * 86_400_000 + 86_400_000;
  return Math.floor((nextMidnight - 6 * 3600_000) / 1000);
}
