import { GuideLink } from "@/components/guide-link";
import { Link } from "@/components/link";
import { LoanChecklist } from "@/components/loan-checklist";
import { MarketingMotion } from "@/components/marketing-motion";
import { MoneyTray } from "@/components/money-tray";
import { Particles } from "@/components/particles";
import { PolicyRate } from "@/components/policy-rate";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { BB_LINKS, FINANCE_FAQ, FINANCE_INQUIRY_HREF, FINANCE_SOON, LOAN_PAPERS, NEEDS } from "@/lib/finance";
import { formatDate, href, type Lang } from "@/lib/i18n";
import { later } from "@/lib/later";
import type { Text } from "@/lib/money-tray";
import { dhakaToday } from "@/lib/news";
import { BB_POLICY_RATES } from "@/lib/policy-rate";
import "@/app/marketing.css";
import "@/app/marketing-finance.css";

/** Futels Finance: where every ৳100 goes (a tray of coins), money planning, and help with the bank. Bangla (/finance) or English (/en/finance). */
export function FinancePage({ lang }: { lang: Lang }) {
  const bn = lang === "bn";
  const x = (text: Text) => text[lang];
  const to = (path: string) => href(lang, path);
  const outside = { target: "_blank", rel: "noopener noreferrer" } as const;
  const plan = { href: to(FINANCE_INQUIRY_HREF), label: bn ? "টাকার পরিকল্পনা নিন" : "Get a money plan" };
  return (
    <div className="futels-marketing ffn-page" lang={lang}>
      <MarketingMotion />
      <SiteNav lang={lang} />
      <main id="top" className="band band-light">
        <header className="wrap ffn-top">
          <div>
            <p className="ffn-brand">
              {/* eslint-disable-next-line @next/next/no-img-element -- a small static SVG */}
              <img src="/icons/products/futels-finance.svg" alt="" width={40} height={40} />
              <span>Futels <span className="prod-sub">Finance</span></span>
              <span className="tool-chip chip-in-development">{bn ? "এখনই পাওয়া যাচ্ছে" : "Available now"}</span>
            </p>
            <h1><span>{bn ? "১০০ টাকা বেচলে" : "You sell ৳100."}</span> <span>{bn ? "আপনার কত থাকে?" : "How much do you keep?"}</span></h1>
          </div>
          <div>
            <p className="ffn-intro">
              {bn
                ? "নিজের হিসাব বসান, দেখুন প্রতি ১০০ টাকা কোথায় যায়। ব্যবসার পুরো পরিকল্পনা বা ব্যাংক লোনের কাগজ লাগলে আমরা আপনার সাথে বসে বানাই।"
                : "Put in your numbers and see where every ৳100 goes. When you need a proper plan for the business, or papers for a bank loan, we write them with you."}
            </p>
            <div className="ffn-actions">
              <a className="pill pill-dark pill-lg" href={plan.href}>{plan.label}</a>
              <a className="pill pill-soft pill-lg" href="#bank-loan">{bn ? "ব্যাংক লোনের কাগজ" : "Bank loan papers"}</a>
            </div>
          </div>
        </header>

        <MoneyTray lang={lang} plan={plan} />

        <section id="planning" className="ffn-needs" aria-labelledby="ffn-needs-title" {...later(1150, 740)}>
          <div className="wrap">
            <div className="ffn-head">
              <h2 id="ffn-needs-title">{bn ? "কোনটা আপনার সাথে মেলে?" : "Which of these sounds like you?"}</h2>
              <p>{bn ? "একটা বেছে নিয়ে ব্যবসার কথা লিখুন। আপনার হিসাব দেখে, আপনার সাথে বসেই আমরা পরিকল্পনাটা লিখি, আর আপনার লোকদের দেখিয়ে দিই কীভাবে চালাতে হয়।" : "Pick one and tell us about your business. We go through your numbers, write the plan with you, and show your team how to use it."}</p>
            </div>
            <ul>
              {NEEDS.map((need) => (
                <li key={need.slug} id={need.slug}>
                  <h3><a href={to(`${FINANCE_INQUIRY_HREF}&need=${need.slug}`)}>{x(need.worry)}<span className="ffn-hidden">{bn ? " এটা নিয়ে লিখুন" : " Write to us about this"}</span></a></h3>
                  <p><b>{x(need.name)}</b> {x(need.gets)}</p>
                  <span aria-hidden="true">
                    <svg viewBox="0 0 20 20" fill="none" width="18" height="18"><path d="M7.5 5l5 5-5 5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="bank-loan" className="ffn-bank" aria-labelledby="ffn-loan-title" {...later(1670, 890)}>
          <div className="wrap">
            <div className="ffn-loan">
              <div>
                <h2 id="ffn-loan-title">{bn ? "লোনের জন্য ব্যাংকে যাচ্ছেন?" : "Going to the bank for a loan?"}</h2>
                <p>{bn ? "আগে কিস্তিটা দেখে নিন, তারপর কাগজগুলো গুছান।" : "Check the instalment first, then get your papers together."}</p>
                <a className="pill pill-dark pill-lg" href="#loan">{bn ? "কিস্তি হিসাব করুন" : "Work out the instalment"}</a>
                <PolicyRate lang={lang} built={dhakaToday()} starts={BB_POLICY_RATES.map((rate) => formatDate(rate.from, lang))} />
              </div>
              <div className="ffn-sheet">
                <h3>{bn ? "যে কাগজগুলো আছে, টিক দিন" : "Tick the papers you already have"}</h3>
                <LoanChecklist lang={lang} items={LOAN_PAPERS.map(x)} />
                <p>
                  {bn ? "একেক ব্যাংকের তালিকা একটু আলাদা, তাই নিজের ব্যাংকে জেনে নিন। আরও আছে " : "Each bank’s list is a little different, so check with yours. There is more on "}
                  <a href={BB_LINKS.smePortal} {...outside}>{bn ? "বাংলাদেশ ব্যাংকের এসএমই পোর্টালে" : "Bangladesh Bank’s SME portal"}</a>{bn ? "।" : "."}
                </p>
                <p>
                  {bn ? "ব্যবসার পরিকল্পনা নেই? " : "No business plan yet? "}
                  <a href={to(`${FINANCE_INQUIRY_HREF}&need=budget`)}>{bn ? "আমরা আপনার সাথে বসে লিখে দিই" : "We’ll write it with you"}</a>{bn ? "।" : "."}
                </p>
              </div>
            </div>

            <div id="bank-help" className="ffn-help">
              <div>
                <h2>{bn ? "ব্যাংক নিয়ে সমস্যা?" : "Trouble with your bank?"}</h2>
                <p>{bn ? "অ্যাকাউন্ট, লোন, কার্ড বা কোনো ফি নিয়ে সমস্যা হলে আগে নিজের ব্যাংকে জানান। সমাধান না হলে বাংলাদেশ ব্যাংকে অভিযোগ করতে পারেন।" : "If it’s about an account, a loan, a card or a fee, tell your own bank first. If they don’t sort it out, you can complain to Bangladesh Bank."}</p>
              </div>
              <div>
                <p><a href={`tel:${BB_LINKS.hotline}`}><strong>{bn ? "১৬২৩৬" : BB_LINKS.hotline}</strong> {bn ? "বাংলাদেশ ব্যাংকের হটলাইন" : "Bangladesh Bank’s hotline"}</a></p>
                <p>
                  <a href={BB_LINKS.complaintForm} {...outside}>{bn ? "অনলাইনে অভিযোগ করুন" : "Complain online"}</a>
                  <a href={BB_LINKS.unclaimed} {...outside}>{bn ? "পুরোনো অ্যাকাউন্টে পড়ে থাকা টাকা খুঁজুন" : "Find money left in an old account"}</a>
                </p>
                <p>{bn ? "এগুলো বাংলাদেশ ব্যাংকের নিজস্ব সেবা। Futels-এর সাথে যুক্ত নয়।" : "These are Bangladesh Bank’s own services. Futels isn’t part of them."}</p>
              </div>
            </div>
          </div>
        </section>

        <section id="software" className="ffn-soft" aria-labelledby="ffn-soft-title" {...later(700, 320)}>
          <div className="wrap ffn-two">
            <div>
              <h2 id="ffn-soft-title">{bn ? "হিসাবের সফটওয়্যার লাগবে?" : "Need software for it?"}</h2>
              <p>
                {bn
                  ? "ঋণের খাতা, বেতনের শিট, স্টকের হিসাব: আপনি যেভাবে কাজ করেন, Futels Developer সেভাবেই বানিয়ে দেয়। খরচ আর সময় ঠিক হয় কাজ শুরুর আগেই।"
                  : "A loan register, a payroll sheet, the value of your stock: Futels Developer builds it around the way you work. You agree the cost and the time before we start."}
              </p>
              <Link className="pill pill-soft pill-lg" href={to("/futels-developer")}>{bn ? "Futels Developer দেখুন" : "See Futels Developer"}</Link>
            </div>
            <div>
              <h3>{bn ? "সবার জন্য শীঘ্রই আসছে" : "Coming soon, for everyone"}</h3>
              <dl>
                {FINANCE_SOON.map((tool) => <div key={tool.name.en}><dt>{x(tool.name)}</dt><dd>{x(tool.text)}</dd></div>)}
              </dl>
            </div>
          </div>
        </section>

        <section id="questions" className="ffn-faq" aria-labelledby="ffn-faq-title" {...later(510, 380)}>
          <div className="wrap ffn-two">
            <div>
              <h2 id="ffn-faq-title">{bn ? "যা জানতে চাইতে পারেন" : "Questions you may have"}</h2>
              <GuideLink slug="futels-finance" lang={lang} />
            </div>
            <div className="ffn-answers">
              {FINANCE_FAQ.map((item) => (
                <details key={item.q.en}>
                  <summary>
                    {x(item.q)}
                    <span aria-hidden="true">
                      <svg viewBox="0 0 20 20" fill="none" width="16" height="16"><path d="M5 7.5l5 5 5-5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </span>
                  </summary>
                  <p>{x(item.a)}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <section className="band band-dark ffn-contact" aria-labelledby="ffn-cta-title" {...later(270, 220)}>
        <Particles tone="dark" />
        <div className="wrap-narrow">
          <h2 id="ffn-cta-title"><span>{bn ? "আপনার ১০০ টাকা কোথায় যায়," : "Let’s find out"}</span> <span>{bn ? "চলুন দেখি" : "where your ৳100 goes"}</span></h2>
          <p>{bn ? "ব্যবসার কথা একটু লিখে পাঠান। কীভাবে সাহায্য করতে পারি, কত খরচ আর কত দিন লাগবে, জানিয়ে দেবো। জিজ্ঞেস করতে টাকা লাগে না।" : "Tell us a little about your business. We’ll say how we can help, what it costs and how long it takes. Asking is free."}</p>
          <a className="pill pill-dark pill-lg" href={plan.href} data-magnetic>{plan.label}</a>
        </div>
      </section>
      <SiteFooter lang={lang} product="Finance" icon="futels-finance" instagram="finance" />
    </div>
  );
}
