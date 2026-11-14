import type { Metadata } from "next";
import { STORE_ORIGIN } from "@/lib/store-host";

/** The /store and /bn/store metadata, with the web addresses changed to store.futels.com (and /bn). */
export function storeHostMetadata(base: Metadata, lang: "en" | "bn"): Metadata {
  const url = lang === "bn" ? `${STORE_ORIGIN}/bn` : STORE_ORIGIN;
  return {
    ...base,
    alternates: { canonical: url, languages: { en: STORE_ORIGIN, bn: `${STORE_ORIGIN}/bn`, "x-default": STORE_ORIGIN } },
    openGraph: { ...base.openGraph, url },
  };
}
