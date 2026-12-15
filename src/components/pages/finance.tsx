import Link from "next/link";
import { FinanceIcon } from "@/components/finance-graphics";
import { FinanceNav } from "@/components/finance-nav";
import { LoanChecklist } from "@/components/loan-checklist";
import { MarketingMotion } from "@/components/marketing-motion";
import { MoneyDesk } from "@/components/money-desk";
import { ProductHero } from "@/components/product-hero";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { BB_LINKS, BB_POLICY_RATE, FINANCE_CONSULTING, FINANCE_FAQ, FINANCE_INQUIRY_HREF, FINANCE_STEPS, FINANCE_TOOLS, LOAN_PAPERS } from "@/lib/finance";
import { formatDate, href, translator, type Lang } from "@/lib/i18n";
import { PROJECT_INQUIRY_HREF } from "@/lib/products";
import "@/app/marketing.css";
import "@/app/marketing-finance.css";

/** Futels Finance: a money desk (profit, loan, savings), planning help and finance tools,
 * in Bangla (/finance) or English (/en/finance). */
export function FinancePage({ lang }: { lang: Lang }) {
  const t = translator(lang);
  const to = (path: string) => href(lang, path);
  const digits = (text: string) => (lang === "bn" ? text.replace(/[0-9]/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]) : text);
  const outside = { target: "_blank", rel: "noopener noreferrer" } as const;
  const sections = [
    { id: "tools", label: t("Calculators") },
    { id: "planning", label: t("Planning") },
    { id: "bank-loan", label: t("Bank loan") },
    { id: "software", label: t("Software") },
    { id: "bank-help", label: t("Bank problems") },
    { id: "questions", label: t("Questions") },
  ];
  return (
    <div className="futels-marketing" lang={lang}>
      <MarketingMotion />
      <SiteNav lang={lang} />
      <FinanceNav label={t("On this page")} items={sections} />
      <main id="top" className="band band-light legal-sec fw-page fn-page">
        <div className="wrap">
          <ProductHero
            guide={{ slug: "futels-finance", lang }}
            icon="futels-finance" name="Futels Finance" color="#d17f12"
            chip={t("Available now")} chipClass="chip-in-development"
            title={t("Profit, loans and savings, worked out in one place")}
            intro={t("Move the sliders and see the answer straight away. When you want a proper plan for your business, we’ll make it with you.")}
          />

          <section id="tools" className="fn-section fn-tools" aria-label={t("Calculators")}>
            <MoneyDesk
              lang={lang}
              labels={{
                tabs: { profit: t("Profit"), loan: t("Loan instalment"), savings: t("Savings") },
                tablist: t("Calculators"),
                example: t("Example numbers. Change them to yours."),
                privacy: t("Worked out on your phone. Nothing you type is sent or saved."),
                advice: t("A quick check, not financial advice."),
                fullPlan: t("Get a full plan"),
                fullPlanHref: to(FINANCE_INQUIRY_HREF),
                profit: {
                  cost: t("Cost of one item"),
                  price: t("Your selling price"),
                  units: t("Items sold in a month"),
                  fixed: t("Fixed costs in a month"),
                  fixedHint: t("Rent, salaries, electricity: costs you pay even if you sell nothing."),
                  headline: t("Profit in a month"),
                  lossHeadline: t("Loss in a month"),
                  perItem: t("Profit on each item"),
                  margin: t("Margin"),
                  breakEven: t("Break even at"),
                  breakEvenValue: t("{n} items a month"),
                  never: t("Never, at this price"),
                  sales: t("Sales"),
                  goods: t("Cost of goods"),
                  fixedShort: t("Fixed costs"),
                  keep: t("Profit"),
                  loss: t("Loss"),
                  verdictProfit: t("You make a profit each month."),
                  verdictLoss: t("You’re losing money each month. Sell more, cut costs or raise the price."),
                  verdictBelow: t("Your price is below your cost, so every sale loses money."),
                },
                loan: {
                  amount: t("Loan amount"),
                  rate: t("Interest a year"),
                  rateHint: t("Ask your bank for its rate. Small business loans usually cost more than the policy rate below."),
                  months: t("Months to repay"),
                  monthsValue: t("{n} months"),
                  headline: t("Each month"),
                  totalInterest: t("Interest in total"),
                  totalPaid: t("You pay back in total"),
                  principal: t("Loan"),
                  interest: t("Interest"),
                  owedTitle: t("Still owed at the end of each year"),
                  yearShort: t("Year {n}"),
                  summary: t("{monthly} a month for {n} months"),
                },
                savings: {
                  perMonth: t("Saved each month"),
                  rate: t("Profit rate a year"),
                  rateHint: t("Ask your bank or scheme for its rate."),
                  years: t("For how many years"),
                  yearsValue: t("{n} years"),
                  headline: t("You’d have"),
                  deposited: t("You put in"),
                  earned: t("Profit earned"),
                  growthTitle: t("How it grows, year by year"),
                  yearShort: t("Year {n}"),
                  summary: t("{earned} more than you put in, after {n} years"),
                  note: t("Banks and savings schemes take tax and fees out of the profit, so you’ll get a little less."),
                },
              }}
            />
          </section>

          <section id="planning" className="fn-section" aria-labelledby="fn-plan-title">
            <div className="fn-head">
              <h2 id="fn-plan-title" className="fw-section-title">{t("Planning with you")}</h2>
              <p className="fw-group-intro">{t("Available now. We sit down with your numbers and give you a clear, written plan.")}</p>
            </div>
            <ul className="fn-rows">
              {FINANCE_CONSULTING.map((item) => (
                <li key={item.slug} id={item.slug} className="fn-row">
                  <FinanceIcon name={item.slug} />
                  <div className="fn-row-main">
                    <h3>{t(item.name)}</h3>
                    <p>{t(item.summary)}</p>
                  </div>
                  <ul className="fn-row-gets" aria-label={t("What you get")}>
                    {item.includes.map((line) => <li key={line}>{t(line)}</li>)}
                  </ul>
                </li>
              ))}
            </ul>
            <a className="pill pill-dark fn-plan-cta" href={to(FINANCE_INQUIRY_HREF)}>{t("Ask about finance planning")}</a>
          </section>

          <section id="bank-loan" className="fn-section" aria-labelledby="fn-loan-title">
            <div className="fn-head">
              <h2 id="fn-loan-title" className="fw-section-title">{t("Getting a bank loan")}</h2>
              <p className="fw-group-intro">{t("Check the instalment in the calculator above, then get your papers ready.")}</p>
            </div>
            <div className="fn-loan">
              <article className="fn-rate">
                <p className="fn-rate-label">{t("Bangladesh Bank policy rate")}</p>
                <p className="fn-rate-big">{digits(BB_POLICY_RATE.percent)}%</p>
                <p className="fn-small">
                  {t("Set on {date}. Banks lend above this rate, so ask your bank for its own.").replace("{date}", formatDate(BB_POLICY_RATE.asOf, lang))}
                </p>
                <a className="fn-small-link" href="#loan">{t("Work out your instalment")}</a>
              </article>
              <article className="fn-papers">
                <h3>{t("Tick the papers you already have")}</h3>
                <LoanChecklist
                  lang={lang}
                  items={LOAN_PAPERS.map((paper) => t(paper))}
                  progress={t("{done} of {total} ready")}
                  allDone={t("All ready. Take them to your bank.")}
                />
                <p className="fn-small">
                  {t("Each bank’s list is a little different, so check with yours.")}{" "}
                  <a href={BB_LINKS.smePortal} {...outside}>{t("Bangladesh Bank SME Portal")}</a>
                </p>
              </article>
              <article className="fn-plan-card">
                <h3>{t("Need a business plan for the bank?")}</h3>
                <p>{t("We’ll make one with you: income, costs and how you’ll repay, written the way banks want to see it.")}</p>
                <a className="pill pill-soft" href={to(FINANCE_INQUIRY_HREF)}>{t("Ask about a business plan")}</a>
              </article>
            </div>
          </section>

          <section id="software" className="fn-section" aria-labelledby="fn-tools-title">
            <div className="fn-head">
              <h2 id="fn-tools-title" className="fw-section-title">{t("Software tools")}</h2>
              <p className="fw-group-intro">{t("Simple apps for your business’s money. The first ones are being planned now, and custom tools can be built for you today.")}</p>
            </div>
            <div className="fn-apps">
              {FINANCE_TOOLS.map((item) => (
                <article key={item.slug} id={item.slug} className={`fn-app${item.soon ? "" : " fn-app-now"}`}>
                  <div className="fn-app-top">
                    <FinanceIcon name={item.slug} />
                    <span className={`fn-status${item.soon ? "" : " fn-status-now"}`}>{t(item.soon ? "Coming soon" : "Available now")}</span>
                  </div>
                  <h3>{t(item.name)}</h3>
                  <p>{t(item.summary)}</p>
                  {!item.soon && (
                    <Link className="fn-small-link" href={to(PROJECT_INQUIRY_HREF)}>{t("Ask for a custom tool")}</Link>
                  )}
                </article>
              ))}
            </div>
          </section>

          <section id="bank-help" className="fin-help fn-section" aria-labelledby="fin-help-title">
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

          <section className="fn-section fw-how" aria-labelledby="fn-how-title">
            <h2 id="fn-how-title" className="fw-section-title">{t("How planning works")}</h2>
            <ol className="fw-steps">
              {FINANCE_STEPS.map((step, i) => (
                <li key={step.title}>
                  <span className="fw-step-num" aria-hidden="true">{digits(String(i + 1))}</span>
                  <h3>{t(step.title)}</h3>
                  <p>{t(step.body)}</p>
                </li>
              ))}
            </ol>
          </section>

          <section id="questions" className="fn-section" aria-labelledby="fn-faq-title">
            <h2 id="fn-faq-title" className="fw-section-title">{t("Questions")}</h2>
            <div className="fn-faq">
              {FINANCE_FAQ.map((item) => (
                <details key={item.q}>
                  <summary>{t(item.q)}</summary>
                  <p>{t(item.a)}</p>
                </details>
              ))}
            </div>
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
