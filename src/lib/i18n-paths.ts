// Language helpers that are safe in the browser (no dictionary): which pages have a Bangla
// version and how links change between /… (Bangla) and /en/… (English). Translation itself is in i18n.ts.

export type Lang = "en" | "bn";

/** Pages that exist in both languages. Bangla is the default: it sits at the plain address ("/founder"), English under /en ("/en/founder"). News posts and help guides too, under /news/… and /docs/…. */
export const BN_PAGES = ["/", "/founder", "/work", "/futels-web", "/futels-developer", "/finance", "/store", "/upcoming", "/futels-security", "/futels-climate", "/futels-library", "/futels-agriculture", "/futels-shield", "/futels-shield/privacy", "/contact", "/news", "/trust", "/privacy", "/terms", "/refund", "/docs", "/developers", "/developers/docs"];

export const hasBangla = (path: string) => BN_PAGES.includes(path) || path.startsWith("/news/") || path.startsWith("/docs/");

/** A link in the given language: Bangla stays "/founder", English becomes "/en/founder". Other apps, files and outside links stay as they are. */
export function href(lang: Lang, path: string): string {
  if (lang === "bn" || !path.startsWith("/") || path.startsWith("//")) return path;
  const [base, rest] = splitSuffix(path);
  if (!hasBangla(base)) return path;
  return base === "/" ? `/en${rest}` : `/en${base}${rest}`;
}

/**
 * Whether next/link can open this address. The others need a plain <a>, which loads the page anew: files, the other
 * Futels apps at our address (Education, AI, the farmer app), and Futels Climate, which asks for the visitor's
 * location: Chrome only allows that when the page was loaded from Climate's own address (Permissions-Policy in
 * next.config.ts), not when it was opened from inside another page.
 */
export const isAppPage = (path: string) => path.startsWith("/") && !/^(\/en)?\/(futels-(education|ai|climate|agriculture\/app)|downloads|updates)(?![\w-])/.test(path);

/** The plain (Bangla) path of any page: "/en/founder" → "/founder", "/en" → "/". */
export function plainPath(pathname: string): string {
  return pathname === "/en" ? "/" : pathname.startsWith("/en/") ? pathname.slice(3) : pathname;
}

/** The current page in the other language, for the language switch. */
export function switchHref(pathname: string, to: Lang): string {
  const plain = plainPath(pathname);
  return to === "en" ? href("en", plain) : plain;
}

/** "21 October 2026" in English, "২১ অক্টোবর ২০২৬" in Bangla. */
export function formatDate(date: string, lang: Lang): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).replace("রী", "রি"); // Node writes জানুয়ারী and ফেব্রুয়ারী, the older spelling
}

function splitSuffix(path: string): [string, string] {
  const i = path.search(/[?#]/);
  return i === -1 ? [path, ""] : [path.slice(0, i) || "/", path.slice(i)];
}
