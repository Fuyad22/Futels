import type { ReactNode } from "react";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import "@/app/marketing.css";

/** Layout for the privacy, terms and trust pages: site nav, a readable column, site footer. */
export function LegalPage({
  eyebrow,
  title,
  updated,
  intro,
  children,
}: {
  eyebrow: string;
  title: string;
  updated?: string;
  intro?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="futels-marketing">
      <SiteNav />
      <main id="top" className="band band-light legal-sec">
        <article className="wrap-narrow">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="legal-title">{title}</h1>
          {updated && <p className="legal-updated mono">Last updated {updated}</p>}
          {intro && <p className="legal-intro">{intro}</p>}
          <div className="legal-body">{children}</div>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
