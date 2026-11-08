// The other apps served under www.futels.com as Next.js "zones". Each is its own deployment
// with basePath = its path; next.config.ts forwards those paths to it, and src/proxy.ts
// forwards the one kind of request the config rewrites get wrong (segment prefetches).
// Used by next.config.ts too, so no imports here.

// Futels Education: repo Fuyad22/futels-education, served at www.futels.com/futels-education.
export const EDUCATION_ORIGIN = (process.env.FUTELS_EDUCATION_ORIGIN || "https://futels-education.vercel.app").replace(/\/$/, "");
// Futels AI: repo Fuyad22/futels-ai, served at www.futels.com/futels-ai.
export const AI_ORIGIN = (process.env.FUTELS_AI_ORIGIN || "https://futels-ai.vercel.app").replace(/\/$/, "");

export const ZONES: { path: string; origin: string }[] = [
  { path: "/futels-education", origin: EDUCATION_ORIGIN },
  { path: "/futels-ai", origin: AI_ORIGIN },
];

/** The zone app that serves a path, or undefined for futels.com's own pages. */
export function zoneOrigin(pathname: string): string | undefined {
  return ZONES.find((z) => pathname === z.path || pathname.startsWith(`${z.path}/`))?.origin;
}
