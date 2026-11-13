import type { CSSProperties } from "react";
import Link from "next/link";
import { CashFlowChart, FinanceIcon } from "@/components/finance-graphics";
import { MarketingMotion } from "@/components/marketing-motion";
import { ProfitCalculator } from "@/components/profit-calculator";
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
  const months = lang === "bn" ? ["জানু", "ফেব্রু", "মার্চ", "এপ্রি", "মে", "জুন"] : ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
  return (
    <div className="futels-marketing" lang={lang}>
      <MarketingMotion />
      <SiteNav lang={lang} />
      <main id="top" className="band band-light legal-sec fw-page">
        <div className="wrap">
          <header className="fin-hero" data-reveal>
            <div>
              <p className="eyebrow">Futels Finance</p>
              <h1 className="legal-title">{t("Money planning and finance tools for small businesses")}</h1>
              <p className="legal-intro">
                {t("We help you plan your business’s money: budgets, cash flow, prices and simple bookkeeping. And we’re building software tools that make it easy every day.")}
              </p>
              <div className="fin-hero-actions">
                <a className="pill pill-dark" href={to(FINANCE_INQUIRY_HREF)}>{t("Ask about finance planning")}</a>
                <a className="pill pill-soft" href="#profit-check">{t("Try the profit check")}</a>
              </div>
            </div>
            <CashFlowChart
              w={{
                example: t("Example"),
                title: t("Cash flow, January to June"),
                moneyIn: t("Money in"),
                moneyOut: t("Money out"),
                balance: t("Balance"),
                months,
                profit: t("Saved so far"),
                profitValue: lang === "bn" ? "৳৭৩,০০০" : "৳73,000",
              }}
            />
          </header>

          <section className="fw-group" aria-labelledby="fin-plan-title" data-reveal style={order(1)}>
            <h2 id="fin-plan-title" className="fw-section-title">{t("Finance planning")}</h2>
            <p className="fw-group-intro">{t("Available now. We sit down with your numbers and give you a clear, written plan.")}</p>
            <div className="work-grid work-grid-featured">
              {FINANCE_CONSULTING.map((item) => (
                <article key={item.slug} id={item.slug} className="work-card">
                  <div className="work-top">
                    <FinanceIcon name={item.slug} />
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

          <section id="profit-check" className="fw-group fin-calc-section" aria-labelledby="fin-calc-title" data-reveal>
            <h2 id="fin-calc-title" className="fw-section-title">{t("Is your price right?")}</h2>
            <p className="fw-group-intro">{t("Type your own numbers and see your profit and the sales you need to break even. Nothing you type leaves this page.")}</p>
            <ProfitCalculator
              lang={lang}
              labels={{
                example: t("Example numbers"),
                cost: t("Cost of one item"),
                price: t("Your selling price"),
                units: t("Items sold in a month"),
                fixed: t("Fixed costs in a month"),
                fixedHint: t("Rent, salaries, electricity: costs you pay even if you sell nothing."),
                perItem: t("Profit on each item"),
                margin: t("Margin"),
                monthly: t("Profit in a month"),
                breakEven: t("Break even at"),
                breakEvenNever: t("Never, at this price"),
                itemsPerMonth: t("{n} items a month"),
                sold: t("Items you sell"),
                breakEvenMark: t("Break even"),
                verdictProfit: t("You make a profit each month."),
                verdictLoss: t("You’re losing money each month. Sell more, cut costs or raise the price."),
                verdictBelowCost: t("Your price is below your cost, so every sale loses money."),
                note: t("A quick check, not financial advice. For a full plan, ask us."),
              }}
            />
          </section>

          <section className="fw-group" aria-labelledby="fin-tools-title" data-reveal style={order(2)}>
            <h2 id="fin-tools-title" className="fw-section-title">{t("Software tools")}</h2>
            <p className="fw-group-intro">{t("Simple apps for your business’s money. The first ones are being planned now, and custom tools can be built for you today.")}</p>
            <div className="work-grid work-grid-featured">
              {FINANCE_TOOLS.map((item) => (
                <article key={item.slug} id={item.slug} className={`work-card${item.soon ? "" : " work-featured"}`}>
                  <div className="work-top">
                    <FinanceIcon name={item.slug} />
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
