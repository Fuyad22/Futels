import type { ReactNode } from "react";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { englishLink, type Lang } from "@/lib/i18n-paths";
import "@/app/marketing.css";

/** Layout for the privacy, terms and trust pages: site nav, a readable column, site footer. */
export function LegalPage({
  lang = "en",
  eyebrow,
  title,
  updated,
  intro,
  translatedFrom,
  children,
}: {
  lang?: Lang;
  eyebrow: string;
  title: string;
  updated?: string;
  intro?: ReactNode;
  /** For a Bangla translation, the English page's path: the note says that version applies if the two differ. */
  translatedFrom?: string;
  children: ReactNode;
}) {
  return (
    <div className="futels-marketing" lang={lang}>
      <SiteNav lang={lang} />
      <main id="top" className="band band-light legal-sec">
        <article className="wrap-narrow">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="legal-title">{title}</h1>
          {updated && <p className="legal-updated mono">{lang === "bn" ? `সর্বশেষ হালনাগাদ ${updated}` : `Last updated ${updated}`}</p>}
          {intro && <p className="legal-intro">{intro}</p>}
          {translatedFrom && (
            <p className="legal-note">
              এটি ইংরেজি সংস্করণের অনুবাদ। দুটির মধ্যে কোনো পার্থক্য থাকলে <a href={englishLink(translatedFrom)} hrefLang="en">ইংরেজি সংস্করণটি</a> প্রযোজ্য হবে।
            </p>
          )}
          <div className="legal-body">{children}</div>
        </article>
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}
