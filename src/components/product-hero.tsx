import type { CSSProperties, ReactNode } from "react";
import { GuideLink } from "@/components/guide-link";
import type { Lang } from "@/lib/i18n-paths";

/**
 * The top of a product or service page (Futels Web, Developer, Security, Finance): the product's name as on the
 * home cards (Futels in ink, the product in grey), its status, the headline, and its icon on the right.
 * The page keeps the Futels colours; `color` only tints the rings around the icon.
 */
export function ProductHero({ icon, name, chip, chipClass, title, intro, color, art, guide, children }: {
  /** File name in /icons/products, without ".svg". */
  icon: string;
  name: string;
  chip?: string;
  chipClass?: string;
  title: string;
  intro: string;
  /** The main colour of the product's icon. */
  color: string;
  /** Replaces the big icon on the right (e.g. the Finance chart). */
  art?: ReactNode;
  /** The product's help guide (a slug in src/lib/docs.ts), linked under the buttons. */
  guide?: { slug: string; lang: Lang };
  /** Buttons under the intro. */
  children?: ReactNode;
}) {
  const [first, ...rest] = name.split(" ");
  const src = `/icons/products/${icon}.svg`;
  return (
    <header className={`page-hero${art ? " page-hero-wide" : ""}`} style={{ "--pc": color } as CSSProperties}>
      <div className="page-hero-text">
        <p className="page-hero-brand">
          {/* eslint-disable-next-line @next/next/no-img-element -- a small static SVG */}
          <img className="page-hero-mini" src={src} alt="" width={40} height={40} />
          <span className="page-hero-name">{first} <span className="prod-sub">{rest.join(" ")}</span></span>
          {chip && <span className={`tool-chip ${chipClass ?? ""}`}>{chip}</span>}
        </p>
        <h1 className="legal-title">{title}</h1>
        <p className="legal-intro">{intro}</p>
        {children && <div className="page-hero-actions">{children}</div>}
        {guide && <GuideLink slug={guide.slug} lang={guide.lang} />}
      </div>
      {art ? (
        <div className="page-hero-custom">{art}</div>
      ) : (
        <div className="page-hero-art" aria-hidden="true">
          <div className="page-hero-ring page-hero-ring-1" />
          <div className="page-hero-ring page-hero-ring-2" />
          {/* eslint-disable-next-line @next/next/no-img-element -- a small static SVG */}
          <img className="page-hero-icon" src={src} alt="" width={168} height={168} fetchPriority="high" />
          <span className="page-hero-dot page-hero-dot-1" />
          <span className="page-hero-dot page-hero-dot-2" />
          <span className="page-hero-dot page-hero-dot-3" />
        </div>
      )}
    </header>
  );
}
