import type { CSSProperties } from "react";

/** Line icons for the page tops that aren't a product (Work, News, Contact and the policy pages). */
const ICONS = {
  work: (
    <>
      <rect x="3.5" y="7" width="17" height="12.5" rx="2.5" />
      <path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3.5 12.5h17M11 12.5v1.5h2v-1.5" />
    </>
  ),
  news: (
    <>
      <path d="M5 5.5h11a1 1 0 0 1 1 1V18a1.5 1.5 0 0 0 1.5 1.5H6.5A2.5 2.5 0 0 1 4 17V6.5a1 1 0 0 1 1-1z" />
      <path d="M17 9h2a1 1 0 0 1 1 1v8a1.5 1.5 0 0 1-3 0M7.5 9h6M7.5 12.5h6M7.5 16h3.5" />
    </>
  ),
  contact: (
    <>
      <path d="M5 5h14a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 17h-7.5L7 20.5V17H5a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 5 5z" />
      <path d="M8 10h8M8 13h5" />
    </>
  ),
  trust: (
    <>
      <path d="M12 3.5 5 6.2v5.3c0 4.4 2.9 7.7 7 9 4.1-1.3 7-4.6 7-9V6.2z" />
      <path d="m8.8 12 2.2 2.2 4.3-4.4" />
    </>
  ),
  privacy: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5M12 14.5v2.5" />
    </>
  ),
  terms: (
    <>
      <path d="M7 3.5h7.5L19 8v11a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 6 19V5a1.5 1.5 0 0 1 1-1.5z" />
      <path d="M14 3.5V8h5M9 12h6M9 15.5h6" />
    </>
  ),
  refund: (
    <>
      <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9" />
      <path d="M4.5 4.5V9H9M12 8.5v7M14.2 10.2c-.4-.7-1.2-1.1-2.2-1.1-1.3 0-2.2.7-2.2 1.6 0 2.1 4.4 1.2 4.4 3.3 0 .9-.9 1.6-2.2 1.6-1 0-1.9-.4-2.3-1.2" />
    </>
  ),
} as const;

export type PageArtIcon = keyof typeof ICONS;

/**
 * The right side of an older page-top panel: an icon on a white tile inside the same slow rings as the
 * product pages (components/product-hero.tsx). Decoration only, hidden from screen readers and on phones.
 */
export function PageArt({ icon, color }: { icon: PageArtIcon; color: string }) {
  return (
    <div className="page-hero-art page-art" aria-hidden="true" style={{ "--pc": color } as CSSProperties}>
      <div className="page-hero-ring page-hero-ring-1" />
      <div className="page-hero-ring page-hero-ring-2" />
      <div className="page-art-tile">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          {ICONS[icon]}
        </svg>
      </div>
      <span className="page-hero-dot page-hero-dot-1" />
      <span className="page-hero-dot page-hero-dot-2" />
      <span className="page-hero-dot page-hero-dot-3" />
    </div>
  );
}
