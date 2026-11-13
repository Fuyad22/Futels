import type { CSSProperties } from "react";
import Link from "next/link";
import { MarketingMotion } from "@/components/marketing-motion";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { FINANCE_CONSULTING, FINANCE_INQUIRY_HREF, FINANCE_STEPS, FINANCE_TOOLS } from "@/lib/finance";
import { href, translator, type Lang } from "@/lib/i18n";
import { PROJECT_INQUIRY_HREF } from "@/lib/products";
import "@/app/marketing.css";

const order = (n: number) => ({ "--d": n }) as CSSProperties;

/** Futels Finance: money planning and software tools, in English (/finance) or Bangla (/bn/finance). */
export function FinancePage({ lang }: { lang: Lang }) {
  const t = translator(lang);
  const to = (path: string) => href(lang, path);
  return (
    <div className="futels-marketing" lang={lang}>
      <MarketingMotion />
      <SiteNav lang={lang} />
      <main id="top" className="band band-light legal-sec fw-page">
        <div className="wrap">
          <header className="work-head" data-reveal>
            <p className="eyebrow">Futels Finance</p>
            <h1 className="legal-title">{t("Money planning and finance tools for small businesses")}</h1>
            <p className="legal-intro">
              {t("We help you plan your business’s money: budgets, cash flow, prices and simple bookkeeping. And we’re building software tools that make it easy every day.")}
            </p>
          </header>

          <section className="fw-group" aria-labelledby="fin-plan-title" data-reveal style={order(1)}>
            <h2 id="fin-plan-title" className="fw-section-title">{t("Finance planning")}</h2>
            <p className="fw-group-intro">{t("Available now. We sit down with your numbers and give you a clear, written plan.")}</p>
            <div className="work-grid work-grid-featured">
              {FINANCE_CONSULTING.map((item) => (
                <article key={item.slug} id={item.slug} className="work-card">
                  <div className="work-top">
                    <p className="work-kind">{t("Planning")}</p>
                    <span className="work-status work-status-live">{t("Available now")}</span>
                  </div>
                  <h3 className="work-name">{t(item.name)}</h3>
                  <p className="work-summary">{t(item.summary)}</p>
                  <ul className="work-highlights">
                    {item.includes.map((line) => <li key={line}>{t(line)}</li>)}
                  </ul>
                </article>
              ))}
            </div>
          </section>

          <section className="fw-group" aria-labelledby="fin-tools-title" data-reveal style={order(2)}>
            <h2 id="fin-tools-title" className="fw-section-title">{t("Software tools")}</h2>
            <p className="fw-group-intro">{t("Simple apps for your business’s money. The first ones are being planned now, and custom tools can be built for you today.")}</p>
            <div className="work-grid work-grid-featured">
              {FINANCE_TOOLS.map((item) => (
                <article key={item.slug} id={item.slug} className={`work-card${item.soon ? "" : " work-featured"}`}>
                  <div className="work-top">
                    <p className="work-kind">{t("Software")}</p>
                    <span className={`work-status ${item.soon ? "work-status-code" : "work-status-live"}`}>
                      {t(item.soon ? "Coming soon" : "Available now")}
                    </span>
                  </div>
                  <h3 className="work-name">{t(item.name)}</h3>
                  <p className="work-summary">{t(item.summary)}</p>
                  <ul className="work-highlights">
                    {item.includes.map((line) => <li key={line}>{t(line)}</li>)}
                  </ul>
                  {!item.soon && (
                    <div className="work-links">
                      <Link className="tool-link" href={to(PROJECT_INQUIRY_HREF)}>{t("Ask for a custom tool")} <span aria-hidden="true">→</span></Link>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>

          <section className="fw-how" aria-labelledby="fin-how-title" data-reveal style={order(3)}>
            <h2 id="fin-how-title" className="fw-section-title">{t("How it works")}</h2>
            <ol className="fw-steps">
              {FINANCE_STEPS.map((step, i) => (
                <li key={step.title}>
                  <span className="fw-step-num" aria-hidden="true">{t(String(i + 1))}</span>
                  <h3>{t(step.title)}</h3>
                  <p>{t(step.body)}</p>
                </li>
              ))}
            </ol>
            <p className="work-more">
              {t("To be clear: we help with business planning and bookkeeping. We don’t give investment advice, and for tax returns or audits you’ll still need a licensed accountant or tax adviser.")}
            </p>
          </section>

          <section className="work-cta" aria-labelledby="fin-cta-title">
            <h2 id="fin-cta-title">{t("Want help with your business’s money?")}</h2>
            <p>{t("Tell us a little about your business, and we’ll tell you how we can help, the cost and the time.")}</p>
            <a className="pill pill-dark pill-lg" href={to(FINANCE_INQUIRY_HREF)}>{t("Ask about finance planning")}</a>
          </section>
        </div>
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}
