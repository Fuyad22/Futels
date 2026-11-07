// Language helpers that are safe in the browser (no dictionary): which pages have a Bangla
// version and how links change between /… and /bn/…. Translation itself is in i18n.ts.

export type Lang = "en" | "bn";

/** Remembers the visitor's choice; the proxy sends English pages to /bn when it is "bn". */
export const LANG_COOKIE = "futels_lang";

/** English pages that have a Bangla version under /bn (news posts too, under /news/…). */
export const BN_PAGES = ["/", "/founder", "/work", "/futels-web", "/contact", "/news", "/trust", "/privacy", "/terms"];

export const hasBangla = (path: string) => BN_PAGES.includes(path) || path.startsWith("/news/");

/** A link in the given language: "/founder" → "/bn/founder". Other apps, files and outside links stay as they are. */
export function href(lang: Lang, path: string): string {
  if (lang === "en" || !path.startsWith("/") || path.startsWith("//")) return path;
  const [base, rest] = splitSuffix(path);
  if (!hasBangla(base)) return path;
  return base === "/" ? `/bn${rest}` : `/bn${base}${rest}`;
}

/** The English path of any page: "/bn/founder" → "/founder", "/bn" → "/". */
export function englishPath(pathname: string): string {
  return pathname === "/bn" ? "/" : pathname.startsWith("/bn/") ? pathname.slice(3) : pathname;
}

/** The current page in the other language, for the language switch. English links carry
 * ?lang=en, which tells the proxy to stop opening pages in Bangla. */
export function switchHref(pathname: string, to: Lang): string {
  const en = englishPath(pathname);
  return to === "bn" ? href("bn", en) : englishLink(en);
}

/** A deliberate link to an English page from a Bangla one (the proxy then remembers English). */
export function englishLink(path: string): string {
  return `${path}${path.includes("?") ? "&" : "?"}lang=en`;
}

/** "21 October 2026" in English, "২১ অক্টোবর ২০২৬" in Bangla. */
export function formatDate(date: string, lang: Lang): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function splitSuffix(path: string): [string, string] {
  const i = path.search(/[?#]/);
  return i === -1 ? [path, ""] : [path.slice(0, i) || "/", path.slice(i)];
}
