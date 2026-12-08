import { Children, Fragment, cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import type { Lang } from "@/lib/i18n-paths";
import { PageArt, type PageArtIcon } from "@/components/page-art";
import "@/app/marketing.css";
import "@/app/marketing-legal.css";

/** The plain text of a heading's contents (for the contents list). */
function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

/** Gives every section heading an id ("s-1", "s-2", …) and collects them for the contents list.
 *  Done on the server while the page renders, so the list costs no JavaScript in the browser. */
function withSectionIds(children: ReactNode, sections: { id: string; title: string }[]): ReactNode {
  return Children.map(children, (child) => {
    if (!isValidElement<{ children?: ReactNode; id?: string }>(child)) return child;
    if (child.type === Fragment) return <>{withSectionIds(child.props.children, sections)}</>;
    if (child.type === "h2") {
      const id = child.props.id ?? `s-${sections.length + 1}`;
      sections.push({ id, title: textOf(child.props.children) });
      return cloneElement(child as ReactElement<{ id?: string; children?: ReactNode }>, { id }, (
        <>
          {child.props.children}
          {/* A link to the section itself, shown on hover: easy to share one part of a policy. */}
          <a className="legal-anchor" href={`#${id}`} aria-hidden="true" tabIndex={-1}>#</a>
        </>
      ));
    }
    return child;
  });
}

const ART_COLOUR: Record<string, string> = {
  trust: "#5c7c6e", privacy: "#5c7c6e", terms: "#c97a22", refund: "#e1512b",
};

/** Layout for the privacy, terms, refund and trust pages: the soft page-top panel, a contents list
 *  (beside the text on computers, folded above it on phones) and a readable column. */
export function LegalPage({
  lang = "en",
  eyebrow,
  title,
  updated,
  intro,
  translatedFrom,
  art,
  eyebrowIcon,
  children,
}: {
  lang?: Lang;
  eyebrow: string;
  title: string;
  updated?: string;
  intro?: ReactNode;
  /** For a Bangla translation, the English page's path: the note says that version applies if the two differ. */
  translatedFrom?: string;
  /** The icon on the right of the page-top panel. */
  art?: PageArtIcon;
  /** A small icon before the eyebrow, e.g. a product's icon on its help guide. */
  eyebrowIcon?: string;
  children: ReactNode;
}) {
  const bn = lang === "bn";
  const sections: { id: string; title: string }[] = [];
  const body = withSectionIds(children, sections);
  const hasContents = sections.length > 2;
  const onThisPage = bn ? "এই পাতায়" : "On this page";
  const contents = (
    <ol className="legal-toc-list">
      {sections.map((s) => (
        <li key={s.id}>
          <a href={`#${s.id}`}>{s.title}</a>
        </li>
      ))}
    </ol>
  );
  return (
    <div className="futels-marketing" lang={lang}>
      <SiteNav lang={lang} />
      <main id="top" className="band band-light legal-sec legal-doc">
        <div className="wrap">
          <header className="work-head legal-panel">
            {art && <PageArt icon={art} color={ART_COLOUR[art] ?? "#5c7c6e"} />}
            {eyebrowIcon ? (
              <p className="eyebrow eyebrow-icon">
                {/* eslint-disable-next-line @next/next/no-img-element -- a small static SVG */}
                <img src={eyebrowIcon} alt="" width={32} height={32} />
                {eyebrow}
              </p>
            ) : (
              <p className="eyebrow">{eyebrow}</p>
            )}
            <h1 className="legal-title">{title}</h1>
            {intro && <p className="legal-intro">{intro}</p>}
            {updated && (
              <p className="legal-updated">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3 2" />
                </svg>
                {bn ? `সর্বশেষ হালনাগাদ ${updated}` : `Last updated ${updated}`}
              </p>
            )}
          </header>

          <div className={hasContents ? "legal-layout" : "legal-layout legal-layout-plain"}>
            {hasContents && (
              <nav className="legal-toc" aria-label={onThisPage}>
                <p className="legal-toc-title">{onThisPage}</p>
                {contents}
              </nav>
            )}
            <article className="legal-article">
              {translatedFrom && (
                <p className="legal-note">
                  এটা ইংরেজি পেজের বাংলা অনুবাদ। দুটোর মধ্যে কোথাও অমিল থাকলে <a href={translatedFrom} hrefLang="en">ইংরেজি পেজের</a> কথাই মানা হবে।
                </p>
              )}
              {hasContents && (
                // Phones: the same contents, folded so the text starts right away.
                <details className="legal-toc-fold">
                  <summary>
                    <span>{onThisPage}</span>
                    <span className="legal-toc-count">{bn ? `${sections.length.toLocaleString("bn-BD")}টি অংশ` : `${sections.length} sections`}</span>
                  </summary>
                  {contents}
                </details>
              )}
              <div className="legal-body">{body}</div>
              <p className="legal-top">
                <a href="#top">{bn ? "ওপরে ফিরে যান" : "Back to top"} <span aria-hidden="true">↑</span></a>
              </p>
            </article>
          </div>
        </div>
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}
