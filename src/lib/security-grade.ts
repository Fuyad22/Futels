// How the grade of a website check is worked out. It stands apart from the scanner (lib/security-scan.ts), which needs
// Node, because the report in the browser (components/shop-front.tsx) uses it too: to say what the next fix would do.
import type { CheckStatus } from "@/lib/security-scan";

export type Grade = "A" | "B" | "C" | "D" | "F";
export const GRADES: Grade[] = ["A", "B", "C", "D", "F"];

/** What each check is worth. A problem costs all of it, something to improve costs half, and a note costs nothing. */
export const POINTS: Record<string, number> = {
  https: 25, certificate: 15, tls: 6, redirect: 8, hsts: 8, csp: 10, frames: 6, nosniff: 4, versions: 4,
  mixed: 8, forms: 8, thirdparty: 2, cookies: 6, spf: 7, dmarc: 7,
};

/** With a problem in one of these, strangers can read what visitors send. Then the grade is F, whatever the points say. */
export const ALWAYS_F = ["https", "certificate", "tls", "forms"];

type Found = { id: string; status: CheckStatus };

/** The score out of 100, its grade, and the grade the points alone would give. */
export function gradeOf(checks: Found[]): { score: number; grade: Grade; byPoints: Grade } {
  let possible = 0;
  let earned = 0;
  for (const { id, status } of checks) {
    if (status === "info") continue;
    const points = POINTS[id] ?? 0;
    possible += points;
    earned += status === "pass" ? points : status === "warn" ? points / 2 : 0;
  }
  const score = possible ? Math.round((earned / possible) * 100) : 0;
  const byPoints = score >= 90 ? "A" : score >= 75 ? "B" : score >= 60 ? "C" : score >= 40 ? "D" : "F";
  return { score, byPoints, grade: checks.some(alwaysF) ? "F" : byPoints };
}

export const alwaysF = ({ id, status }: Found) => status === "fail" && ALWAYS_F.includes(id);
