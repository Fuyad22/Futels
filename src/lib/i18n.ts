import "server-only";
import { BN } from "./i18n-bn";
import type { Lang } from "./i18n-paths";

// The public site in Bangla (/, /founder, …, the default) and English (/en, /en/founder, …).
// Pages are written in English and wrapped in t(); the Bangla comes from i18n-bn.ts, and
// anything not translated yet shows in English. Server-only, so visitors never download
// the dictionary: client components get their text already translated, as props.

export * from "./i18n-paths";

/** Translator for one language: t("Contact us") → "যোগাযোগ করুন" in Bangla. */
export function translator(lang: Lang): (en: string) => string {
  return lang === "bn" ? (en) => BN[en] ?? en : (en) => en;
}
