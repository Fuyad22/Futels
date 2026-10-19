import type { Metadata } from "next";

// One place for the canonical address and social-sharing tags of public pages, so
// every page points search engines and link previews at its own www.futels.com URL
// (not the homepage, and not a variant with ?next=… or a different host).

export const DEFAULT_TITLE = "Futels: Future Intelligence Tools";
export const DEFAULT_DESCRIPTION =
  "Futels is a software studio making small, sharp software one product at a time: client approvals first, then payments with Futels Finance, plus AI, education, agriculture and security tools, and custom websites and apps with Futels Developer.";

// A page that sets its own openGraph loses the image inherited from app/opengraph-image.png,
// so it is listed explicitly.
const SHARE_IMAGE = {
  url: "/opengraph-image.png",
  width: 1200,
  height: 630,
  alt: "Futels: Future Intelligence Tools. The Futels logo on black with the product lines Approvals, Finance, AI, Education, Developer, Agriculture and Security.",
};

/** Metadata for a public page: canonical URL plus matching Open Graph and X/Twitter tags. */
export function pageMetadata({
  path,
  title,
  description = DEFAULT_DESCRIPTION,
}: {
  /** Site-relative path, e.g. "/trust". Resolved against metadataBase (www.futels.com). */
  path: string;
  /** Page title without the brand; omit for the homepage. */
  title?: string;
  description?: string;
}): Metadata {
  const fullTitle = title ? `${title} | Futels` : DEFAULT_TITLE;
  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: "Futels",
      locale: "en_US",
      url: path,
      title: fullTitle,
      description,
      images: [SHARE_IMAGE],
    },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [SHARE_IMAGE] },
  };
}

/** For signed-in and one-off pages that should never appear in search results. */
export const PRIVATE_PAGE: Metadata["robots"] = { index: false, follow: false };
