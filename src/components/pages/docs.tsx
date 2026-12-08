import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/icons";
import { LegalPage } from "@/components/legal-page";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { DOC_GROUPS, DOC_GUIDES, type DocGuide, type DocSection } from "@/lib/docs";
import { formatDate, href, type Lang } from "@/lib/i18n";
import "@/app/marketing.css";
import "@/app/marketing-docs.css";

// The other Futels apps (Education, AI, Agriculture) are separate apps, so they need a plain <a>.
const isAppPage = (to: string) => to.startsWith("/") && !/^\/futels-(education|ai|agriculture)/.test(to);

function SmartLink({ to, lang, className, children }: { to: string; lang: Lang; className?: string; children: ReactNode }) {
  if (/^(https?:|mailto:)/.test(to)) {
    const outside = to.startsWith("http");
    return <a className={className} href={to} {...(outside ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{children}</a>;
  }
  const local = href(lang, to);
  return isAppPage(to) ? <Link className={className} href={local}>{children}</Link> : <a className={className} href={local}>{children}</a>;
}

/** Text with [label](link) links and email addresses turned into links. */
function Rich({ text, lang }: { text: string; lang: Lang }) {
  const parts = text.split(/(\[[^\]]+\]\([^)\s]+\)|[\w.+-]+@[\w-]+\.[\w.-]*\w)/g);
  return (
    <>
      {parts.map((part, i) => {
        const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
        if (link) return <SmartLink key={i} to={link[2]} lang={lang}>{link[1]}</SmartLink>;
        if (/^[\w.+-]+@[\w-]+\.[\w.-]*\w$/.test(part)) return <a key={i} href={`mailto:${part}`}>{part}</a>;
        return <Fragment key={i}>{part}</Fragment>;
      })}
    </>
  );
}

const iconSrc = (guide: DocGuide) => (guide.icon === "futels" ? "/icon.svg" : `/icons/products/${guide.icon}.svg`);

/** One section, as a fragment whose first child is the <h2>: LegalPage finds the headings among its direct
 *  children (and inside fragments) to build the contents list, so it is called as a function, not used as a component. */
function renderSection(section: DocSection, lang: Lang) {
  return (
    <Fragment key={section.title}>
      <h2>{section.title}</h2>
      {section.text?.map((p) => <p key={p}><Rich text={p} lang={lang} /></p>)}
      {section.steps && (
        <ol className="docs-steps">
          {section.steps.map((step) => <li key={step}><Rich text={step} lang={lang} /></li>)}
        </ol>
      )}
      {section.list && (
        <ul>
          {section.list.map((item) => <li key={item}><Rich text={item} lang={lang} /></li>)}
        </ul>
      )}
      {section.after?.map((p) => <p key={p}><Rich text={p} lang={lang} /></p>)}
      {section.faq && (
        <div className="docs-faq">
          {section.faq.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p><Rich text={a} lang={lang} /></p>
            </details>
          ))}
        </div>
      )}
    </Fragment>
  );
}

/** One product's help guide: /docs/<slug> (Bangla) or /en/docs/<slug>. */
export function DocGuidePage({ guide, lang }: { guide: DocGuide; lang: Lang }) {
  const bn = lang === "bn";
  const sections = guide[lang];
  const others = DOC_GUIDES.filter((other) => other.slug !== guide.slug && other.group === guide.group).slice(0, 3);
  return (
    <LegalPage
      lang={lang}
      eyebrow={guide.slug === "getting-started" ? (bn ? "সাহায্য" : "Help") : guide.name}
      eyebrowIcon={iconSrc(guide)}
      title={guide.slug === "getting-started" ? (bn ? "Futels দিয়ে শুরু করুন" : "Getting started with Futels") : bn ? `${guide.name} ব্যবহারের গাইড` : `How to use ${guide.name}`}
      updated={formatDate(guide.updated, lang)}
      intro={
        <>
          {guide.summary[lang]}
          <span className="docs-intro-links">
            <Link href={href(lang, "/docs")}>{bn ? "← সব গাইড" : "← All guides"}</Link>
            {guide.open && (
              <SmartLink className="docs-open" to={guide.open.href} lang={lang}>
                {guide.open.label[lang]} <ArrowRightIcon width="14" height="14" aria-hidden="true" />
              </SmartLink>
            )}
          </span>
        </>
      }
    >
      {sections.map((s) => renderSection(s, lang))}
      <h2>{bn ? "আরও সাহায্য" : "More help"}</h2>
      <p>
        <Rich
          lang={lang}
          text={
            bn
              ? "এখানে উত্তর না পেলে support@futels.tech-এ ইমেইল করুন, অথবা [যোগাযোগ ফর্মে](/contact) লিখুন। ৩ কর্মদিবসের মধ্যে উত্তর দিই।"
              : "Didn’t find your answer? Email support@futels.tech or use the [contact form](/contact). We reply within 3 working days."
          }
        />
      </p>
      {others.length > 0 && (
        <ul className="docs-related">
          {others.map((other) => (
            <li key={other.slug}>
              <Link href={href(lang, `/docs/${other.slug}`)}>{other.name}</Link>
            </li>
          ))}
        </ul>
      )}
    </LegalPage>
  );
}

/** All guides: /docs (Bangla) or /en/docs. */
export function DocsIndexPage({ lang }: { lang: Lang }) {
  const bn = lang === "bn";
  return (
    <div className="futels-marketing" lang={lang}>
      <SiteNav lang={lang} />
      <main id="top" className="band band-light legal-sec docs-index">
        <div className="wrap">
          <header className="work-head docs-head">
            <p className="eyebrow">{bn ? "সাহায্য" : "Help"}</p>
            <h1 className="legal-title">{bn ? "Futels গাইড" : "Futels guides"}</h1>
            <p className="legal-intro">
              {bn
                ? "প্রতিটি Futels অ্যাপ আর সেবা কীভাবে ব্যবহার করবেন, ধাপে ধাপে, সহজ কথায়। নতুন হলে “শুরু এখান থেকে” দিয়ে শুরু করুন।"
                : "How to use every Futels app and service, step by step, in plain words. New here? Begin with Start here."}
            </p>
          </header>

          {DOC_GROUPS.map((group) => {
            const guides = DOC_GUIDES.filter((guide) => guide.group === group.id);
            if (guides.length === 0) return null;
            return (
              <section key={group.id} className="docs-group" aria-labelledby={`docs-${group.id}`}>
                <h2 id={`docs-${group.id}`} className="docs-group-title">{group.title[lang]}</h2>
                <div className={group.id === "start" ? "docs-grid docs-grid-start" : "docs-grid"}>
                  {guides.map((guide) => (
                    <Link key={guide.slug} className="docs-card" href={href(lang, `/docs/${guide.slug}`)}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- a small static SVG */}
                      <img src={iconSrc(guide)} alt="" width={44} height={44} loading="lazy" decoding="async" />
                      <span className="docs-card-text">
                        <span className="docs-card-name">{guide.slug === "getting-started" ? (bn ? "শুরু এখান থেকে" : "Start here") : guide.name}</span>
                        <span className="docs-card-summary">{guide.summary[lang]}</span>
                      </span>
                      <ArrowRightIcon className="docs-card-arrow" width="16" height="16" aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </section>
            );
          })}

          <section className="docs-help" aria-labelledby="docs-help">
            <h2 id="docs-help">{bn ? "উত্তর খুঁজে পাচ্ছেন না?" : "Can’t find an answer?"}</h2>
            <p>
              <Rich
                lang={lang}
                text={bn ? "support@futels.tech-এ ইমেইল করুন, অথবা [যোগাযোগ ফর্মে](/contact) লিখুন। ৩ কর্মদিবসের মধ্যে উত্তর দিই।" : "Email support@futels.tech or use the [contact form](/contact). We reply within 3 working days."}
              />
            </p>
          </section>
        </div>
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}
