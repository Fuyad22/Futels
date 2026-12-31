"use client";

import { useSyncExternalStore } from "react";
import { preload } from "react-dom";
import { BANGLA_FONTS, HEADING_FONT, WORD_FONT } from "@/lib/fonts";
import type { Lang } from "@/lib/i18n";
import { WAIT_FOR_LETTERS } from "@/lib/wait-for-letters";

const FONT = { as: "font", type: "font/woff2", crossOrigin: "anonymous" } as const;
const noSubscribe = () => () => {};

/**
 * Asks early for what the first screen needs besides the text font (app/layout.tsx), so that no words change their look later. Bangla
 * pages: the Bangla font, of which each screen takes only its own file, and a script that waits a moment for it (lib/wait-for-letters.ts).
 * English pages: the heading font and the few Bangla letters of the menu.
 *
 * A client component on purpose: Next.js puts the page-not-found page (app/not-found.tsx, in English) into the data of every page, and
 * asked for from a server component its fonts would be fetched on all of them. And preload() calls, not <link> tags: React puts those
 * before the pictures in the page, and tags after them.
 */
export function FirstFonts({ lang }: { lang: Lang }) {
  // The script belongs to the page as it was sent; when a visitor moves here from another page, the font is already there.
  const asSent = useSyncExternalStore(noSubscribe, () => false, () => true);
  if (lang === "bn") {
    for (const { href, media } of BANGLA_FONTS) preload(href, { ...FONT, media });
    return asSent && <script dangerouslySetInnerHTML={{ __html: WAIT_FOR_LETTERS }} />;
  }
  preload(HEADING_FONT, FONT);
  preload(WORD_FONT, FONT);
  return null;
}
