import type { Metadata } from "next";
import { hasBangla, href, type Lang } from "./i18n-paths";

// One place for the canonical address and social-sharing tags of public pages, so
// every page points search engines and link previews at its own www.futels.com URL
// (not the homepage, and not a variant with ?next=… or a different host).

export const DEFAULT_TITLE = "Futels Technology: Software Company in Bangladesh";
export const DEFAULT_DESCRIPTION =
  "Futels Technology (Futels) is a software company in Bangladesh. We build custom websites and apps, and make tools for schools, farmers and freelancers.";
export const DEFAULT_TITLE_BN = "Futels Technology: বাংলাদেশের সফটওয়্যার কোম্পানি";
export const DEFAULT_DESCRIPTION_BN =
  "Futels Technology বাংলাদেশের একটি সফটওয়্যার কোম্পানি। আমরা ব্যবসার জন্য ওয়েবসাইট আর অ্যাপ বানাই, আর স্কুল, কৃষক ও ফ্রিল্যান্সারদের জন্য সহজ অ্যাপ তৈরি করি।";

// A page that sets its own openGraph loses the image inherited from app/opengraph-image.png,
// so it is listed explicitly.
const SHARE_IMAGE = {
  url: "/opengraph-image.png",
  width: 1200,
  height: 630,
  alt: "Futels: Future Intelligence Tools. The Futels logo on black with the product lines Finance, AI, Education, Developer, Agriculture and Security.",
};

/** Metadata for a public page: canonical URL plus matching Open Graph and X/Twitter tags. */
export function pageMetadata({
  path,
  title,
  description,
  lang = "en",
}: {
  /** The page's plain path, e.g. "/trust" (English pages pass the same path with lang "en", and it becomes /en/trust). Resolved against metadataBase (www.futels.com). */
  path: string;
  /** Page title without the brand; omit for the homepage. */
  title?: string;
  description?: string;
  lang?: Lang;
}): Metadata {
  const bn = lang === "bn";
  const url = href(lang, path);
  const desc = description ?? (bn ? DEFAULT_DESCRIPTION_BN : DEFAULT_DESCRIPTION);
  const fullTitle = title ? `${title} | Futels Technology` : bn ? DEFAULT_TITLE_BN : DEFAULT_TITLE;
  // Pages in both languages point search engines at each other (hreflang).
  const languages = hasBangla(path) ? { en: href("en", path), bn: path, "x-default": path } : undefined;
  return {
    ...(title ? { title } : bn ? { title: { absolute: DEFAULT_TITLE_BN } } : {}),
    description: desc,
    alternates: { canonical: url, ...(languages ? { languages } : {}) },
    openGraph: {
      type: "website",
      siteName: "Futels Technology",
      locale: bn ? "bn_BD" : "en_US",
      alternateLocale: languages ? [bn ? "en_US" : "bn_BD"] : undefined,
      url,
      title: fullTitle,
      description: desc,
      images: [SHARE_IMAGE],
    },
    twitter: { card: "summary_large_image", title: fullTitle, description: desc, images: [SHARE_IMAGE] },
  };
}

/** For signed-in and one-off pages that should never appear in search results. */
export const PRIVATE_PAGE: Metadata["robots"] = { index: false, follow: false };
