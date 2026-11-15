import type { Metadata } from "next";
import { STORE_ORIGIN } from "@/lib/store-host";

/** The /store and /en/store metadata, with the web addresses changed to store.futels.com (and /en). */
export function storeHostMetadata(base: Metadata, lang: "en" | "bn"): Metadata {
  const url = lang === "en" ? `${STORE_ORIGIN}/en` : STORE_ORIGIN;
  return {
    ...base,
    alternates: { canonical: url, languages: { en: `${STORE_ORIGIN}/en`, bn: STORE_ORIGIN, "x-default": STORE_ORIGIN } },
    openGraph: { ...base.openGraph, url },
  };
}
