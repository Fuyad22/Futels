// Futels' official social media pages, shown in the footer and listed as `sameAs`
// in the Organization structured data. Links only, without share-tracking parameters.
export const SOCIAL_LINKS = [
  { network: "facebook", label: "Facebook", href: "https://www.facebook.com/profile.php?id=61595570368796" },
  { network: "instagram", label: "Instagram", href: "https://www.instagram.com/futelstech" },
  { network: "linkedin", label: "LinkedIn", href: "https://www.linkedin.com/company/futels-technology/" },
] as const;

/** Each product's own Instagram account; its page's footer links there instead of @futelstech. */
export const PRODUCT_INSTAGRAM = {
  finance: "futelsfinance",
  security: "futelssecure",
  education: "futelsedu",
  ai: "futelsai",
  agriculture: "futelsagriculture",
} as const;

export type ProductInstagram = keyof typeof PRODUCT_INSTAGRAM;
