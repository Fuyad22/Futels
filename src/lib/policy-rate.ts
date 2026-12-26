/**
 * Bangladesh Bank's policy (repo) rate, copied by hand with the day each one starts, oldest first. /finance shows the
 * one in force today and says when the next one starts. Add a line when Bangladesh Bank changes it.
 * Checked on 2026-12-26 in news reports of its circulars (UNB, 2 Aug 2026; Dhaka Tribune and The Daily Star, 23 Dec 2026).
 */
export const BB_POLICY_RATES = [
  { percent: "9.50", from: "2026-08-02" },
  { percent: "9.00", from: "2027-01-03" },
];

/** The rate in force on a day ("2026-12-26"), and the next one if it is already known. */
export function policyRate(day: string) {
  const at = Math.max(BB_POLICY_RATES.findLastIndex((rate) => rate.from <= day), 0);
  return { now: BB_POLICY_RATES[at], next: BB_POLICY_RATES.at(at + 1) };
}
