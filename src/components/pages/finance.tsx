import type { CSSProperties } from "react";
import Link from "next/link";
import { CashFlowChart, FinanceIcon } from "@/components/finance-graphics";
import { MarketingMotion } from "@/components/marketing-motion";
import { LoanCalculator } from "@/components/loan-calculator";
import { ProfitCalculator } from "@/components/profit-calculator";
import { ProductHero } from "@/components/product-hero";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { BB_LINKS, BB_POLICY_RATE, FINANCE_CONSULTING, FINANCE_INQUIRY_HREF, FINANCE_STEPS, FINANCE_TOOLS, LOAN_PAPERS } from "@/lib/finance";
import { formatDate, href, translator, type Lang } from "@/lib/i18n";
import { PROJECT_INQUIRY_HREF } from "@/lib/products";
import "@/app/marketing.css";
import "@/app/marketing-finance.css";

const order = (n: number) => ({ "--d": n }) as CSSProperties;

/** Futels Finance: money planning and software tools, in Bangla (/finance) or English (/en/finance). */
export function FinancePage({ lang }: { lang: Lang }) {
  const t = translator(lang);
  const to = (path: string) => href(lang, path);
  const digits = (text: string) => (lang === "bn" ? text.replace(/[0-9]/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]) : text);
  const outside = { target: "_blank", rel: "noopener noreferrer" } as const;
  const bn = lang === "bn";
  const months = lang === "bn" ? ["জানু", "ফেব্রু", "মার্চ", "এপ্রি", "মে", "জুন"] : ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
  return (
    <div className="futels-marketing" lang={lang}>
      <MarketingMotion />
      <SiteNav lang={lang} />
      <main id="top" className="band band-light legal-sec fw-page fin-page">
        <div className="wrap">
          <ProductHero
            guide={{ slug: "futels-finance", lang }}
            icon="futels-finance" name="Futels Finance" color="#d17f12"
            chip={t("Available now")} chipClass="chip-in-development"
            title={t("Money planning and finance tools for small businesses")}
            intro={t("We help you plan your business’s money: budgets, cash flow, prices and simple bookkeeping. And we’re building software tools that make it easy every day.")}
            art={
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
            }
          >
            <a className="pill pill-dark pill-lg" href={to(FINANCE_INQUIRY_HREF)}>{t("Ask about finance planning")}</a>
            <a className="pill pill-soft pill-lg" href="#profit-check">{t("Try the profit check")}</a>
          </ProductHero>

          <nav className="fin-jump" aria-label={bn ? "এই পাতায়" : "On this page"} data-reveal>
            <a href="#planning">{bn ? "পরিকল্পনা" : "Planning"}</a>
            <a href="#profit-check">{bn ? "লাভের হিসাব" : "Profit check"}</a>
            <a href="#loan">{bn ? "লোনের কিস্তি" : "Loan calculator"}</a>
            <a href="#tools">{bn ? "সফটওয়্যার টুল" : "Software tools"}</a>
            <a href="#bank-help">{bn ? "ব্যাংক নিয়ে সমস্যা" : "Bank problems"}</a>
          </nav>

          <section id="planning" className="fw-group" aria-labelledby="fin-plan-title" data-reveal style={order(1)}>
            <p className="fin-kicker">{bn ? "সেবা" : "Service"}</p>
            <h2 id="fin-plan-title" className="fw-section-title">{t("Finance planning")}</h2>
            <p className="fw-group-intro">{t("Available now. We sit down with your numbers and give you a clear, written plan.")}</p>
            <div className="work-grid work-grid-featured">
              {FINANCE_CONSULTING.map((item) => (
                <article key={item.slug} id={item.slug} className="work-card">
                  <div className="work-top">
                    <FinanceIcon name={item.slug} />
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
            <p className="fin-kicker">{bn ? "ফ্রি ক্যালকুলেটর" : "Free calculator"}</p>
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

          <section id="loan" className="fw-group fin-calc-section" aria-labelledby="fin-loan-title" data-reveal>
            <p className="fin-kicker">{bn ? "ফ্রি ক্যালকুলেটর" : "Free calculator"}</p>
            <h2 id="fin-loan-title" className="fw-section-title">{t("Need a loan?")}</h2>
            <p className="fw-group-intro">{t("See what you’d pay each month before you go to the bank, and which papers to take with you.")}</p>
            <LoanCalculator
              lang={lang}
              labels={{
                example: t("Example numbers"),
                amount: t("Loan amount"),
                rate: t("Interest a year"),
                rateHint: t("Ask your bank for its rate. Small business loans usually cost more than the policy rate below."),
                months: t("Months to repay"),
                monthly: t("Each month"),
                totalInterest: t("Interest in total"),
                totalPaid: t("You pay back in total"),
                loan: t("Loan"),
                interest: t("Interest"),
                summary: t("{monthly} a month for {months} months"),
              }}
            />
            <div className="fin-loan-info">
              <article className="fin-info-card">
                <p className="fin-info-kicker">{t("Bangladesh Bank policy rate")}</p>
                <p className="fin-info-big">{digits(BB_POLICY_RATE.percent)}%</p>
                <p className="fin-info-small">
                  {t("Set on {date}. Banks lend above this rate, so ask your bank for its own.").replace("{date}", formatDate(BB_POLICY_RATE.asOf, lang))}
                </p>
              </article>
              <article className="fin-info-card">
                <h3>{t("Papers banks usually ask for")}</h3>
                <ul className="work-highlights">
                  {LOAN_PAPERS.map((paper) => <li key={paper}>{t(paper)}</li>)}
                </ul>
                <p className="fin-info-small">
                  {t("Each bank’s list is a little different, so check with yours.")}{" "}
                  <a href={BB_LINKS.smePortal} {...outside}>{t("Bangladesh Bank SME Portal")} <span aria-hidden="true">↗</span></a>
                </p>
              </article>
              <article className="fin-info-card fin-info-dark">
                <h3>{t("Need a business plan for the bank?")}</h3>
                <p>{t("We’ll make one with you: income, costs and how you’ll repay, written the way banks want to see it.")}</p>
                <a className="pill pill-soft card-link" href={to(FINANCE_INQUIRY_HREF)}>{t("Ask about a business plan")}</a>
              </article>
            </div>
            <p className="fin-calc-note">{t("The calculator uses the usual equal monthly instalment (EMI) method. Your bank’s figure may differ a little because of fees.")}</p>
          </section>

          <section id="tools" className="fw-group" aria-labelledby="fin-tools-title" data-reveal style={order(2)}>
            <p className="fin-kicker">{bn ? "সফটওয়্যার" : "Software"}</p>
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
                      <Link className="tool-link card-link" href={to(PROJECT_INQUIRY_HREF)}>{t("Ask for a custom tool")} <span aria-hidden="true">→</span></Link>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>

          <section id="bank-help" className="fin-help" aria-labelledby="fin-help-title" data-reveal>
            <div className="fin-help-text">
              <p className="fin-help-kicker">{t("Free help from Bangladesh Bank")}</p>
              <h2 id="fin-help-title">{t("Problem with your bank?")}</h2>
              <p>{t("If your bank won’t sort out a problem with your account, a loan, a card or a fee, you can complain to Bangladesh Bank for free.")}</p>
              <p className="fin-help-note">{t("This is Bangladesh Bank’s own service. Futels isn’t part of it; we just want you to know about it.")}</p>
            </div>
            <ul className="fin-help-list">
              <li><a href={`tel:${BB_LINKS.hotline}`}><b>{digits(BB_LINKS.hotline)}</b><span>{t("Call the hotline")}</span></a></li>
              <li><a href={BB_LINKS.complaintForm} {...outside}><b>{t("Complain online")}</b><span>{t("Bangladesh Bank’s complaint form")}</span></a></li>
              <li><a href={BB_LINKS.complaintApp} {...outside}><b>{t("Complaint app")}</b><span>{t("Bangladesh Bank’s Android app")}</span></a></li>
              <li><a href={BB_LINKS.unclaimed} {...outside}><b>{t("Money left in an old account?")}</b><span>{t("Find unclaimed bank money")}</span></a></li>
            </ul>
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
      <SiteFooter lang={lang} product="Finance" icon="futels-finance" instagram="finance" />
    </div>
  );
}
