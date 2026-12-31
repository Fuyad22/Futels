import { GuideLink } from "@/components/guide-link";
import { LedgerDesk } from "@/components/ledger-desk";
import { Link } from "@/components/link";
import { MarketingMotion } from "@/components/marketing-motion";
import { OneBill } from "@/components/one-bill";
import { Particles } from "@/components/particles";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { FAQ, KINDS, QUOTE, STEPS, type Text } from "@/lib/developer-page";
import { href, type Lang } from "@/lib/i18n";
import { later } from "@/lib/later";
import { PROJECT_INQUIRY_HREF } from "@/lib/products";
import "@/app/marketing.css";
import "@/app/marketing-futels-developer.css";

/** Futels Developer: custom software for a business, in Bangla (/futels-developer) or English (/en/futels-developer). */
export function FutelsDeveloperPage({ lang }: { lang: Lang }) {
  const bn = lang === "bn";
  const x = (text: Text) => text[lang];
  const to = (path: string) => href(lang, path);
  const start = to(PROJECT_INQUIRY_HREF);
  const startLabel = bn ? "কাজ শুরু করুন" : "Start a project";
  return (
    <div className="futels-marketing fdv-page" lang={lang}>
      <MarketingMotion />
      <SiteNav lang={lang} />
      <main id="top" className="band band-light">
        <header className="wrap fdv-top">
          <div>
            <p className="fdv-brand">
              {/* eslint-disable-next-line @next/next/no-img-element -- a small static SVG */}
              <img src="/icons/products/futels-developer.svg" alt="" width={40} height={40} />
              <span>Futels <span className="prod-sub">Developer</span></span>
              <span className="tool-chip chip-taking-projects">{bn ? "কাজ নিচ্ছি" : "Taking projects"}</span>
            </p>
            <h1>{bn ? "আপনার খাতাটাই হবে আপনার সফটওয়্যার" : "Your ledger becomes your software"}</h1>
          </div>
          <div>
            <p className="fdv-intro">
              {bn
                ? "বিল, স্টক, হাজিরা, বাকি: এখন যেভাবে খাতায় লেখেন, সেই নিয়মেই আপনার ব্যবসার জন্য সফটওয়্যার বানাই। খরচ আর সময় জানিয়ে দিই কাজ শুরুর আগেই।"
                : "Bills, stock, attendance, dues: we build software for your business that follows the way you already write things down. You know the cost and the time before any work starts."}
            </p>
            <div className="fdv-actions">
              <a className="pill pill-dark pill-lg" href={start}>{startLabel}</a>
              <Link className="pill pill-soft pill-lg" href={to("/work")}>{bn ? "আগের কাজ দেখুন" : "See past work"}</Link>
            </div>
          </div>
        </header>

        <LedgerDesk lang={lang} />

        <section className="fdv-once" aria-labelledby="fdv-once-title" {...later(1200, 690)}>
          <div className="wrap">
            <div className="fdv-head">
              <h2 id="fdv-once-title">{bn ? "একবার লিখুন, চার\u00a0জায়গায় উঠে\u00a0যাবে" : "Write it once. Four\u00a0places\u00a0follow."}</h2>
              <p>
                {bn
                  ? "খাতায় একটা বিক্রি লিখতে হয় স্টকে, বাকিতে, দিনের হিসাবে, আবার ক্রেতাকেও জানাতে হয়। সফটওয়্যারে শুধু বিলটা বানান। নিচে বদলে দেখুন।"
                  : "On paper, one sale goes in the stock, the dues and the day’s accounts, and then you still have to tell the customer. In software you only make the bill. Change it and see."}
              </p>
            </div>
            <OneBill lang={lang} />
          </div>
        </section>

        <section className="fdv-kinds" aria-labelledby="fdv-kinds-title" {...later(930, 590)}>
          <div className="wrap">
            <div className="fdv-head">
              <h2 id="fdv-kinds-title">{bn ? "আপনি কোন খাতাগুলো রাখেন?" : "Which ledgers do you keep?"}</h2>
              <p>{bn ? "যে খাতা এখন রাখেন, সেটাই হয় সফটওয়্যারের একেকটা অংশ। এগুলো উদাহরণ, আপনার কাজ অন্যরকম হলে সেভাবেই বানাবো।" : "Each ledger you keep today becomes one part of the software. These are examples. If your work is different, we build it your way."}</p>
            </div>
            <div className="fdv-pick">
              <fieldset>
                <legend className="fdv-hidden">{bn ? "আপনার কাজের ধরন" : "Your kind of business"}</legend>
                {KINDS.map((kind, i) => (
                  <label key={kind.slug}>
                    <input type="radio" name="fdv-kind" value={kind.slug} defaultChecked={i === 0} />
                    <span>{x(kind.name)}</span>
                  </label>
                ))}
              </fieldset>
              <div>
                {KINDS.map((kind) => (
                  <div key={kind.slug} className="fdv-panel" data-kind={kind.slug}>
                    <table>
                      <caption>{x(kind.name)}</caption>
                      <thead><tr><th scope="col">{bn ? "এখন" : "Today"}</th><th scope="col">{bn ? "সফটওয়্যারে" : "In software"}</th></tr></thead>
                      <tbody>
                        {kind.books.map((b) => <tr key={b.book.en}><th scope="row">{x(b.book)}</th><td>{x(b.soft)}</td></tr>)}
                      </tbody>
                    </table>
                    <a className="pill pill-dark pill-lg" href={to(`${PROJECT_INQUIRY_HREF}&kind=${kind.slug}`)}>
                      {startLabel}<span className="fdv-hidden">{`: ${x(kind.name)}`}</span>
                    </a>
                  </div>
                ))}
              </div>
            </div>
            <p className="fdv-else">
              {bn ? "স্কুল, মাদ্রাসা বা কোচিং চালান? তার জন্য " : "Running a school, madrasa or coaching centre? For that we have "}
              <a href="/futels-education">Futels Education</a>{bn ? " আছে। শুধু ওয়েবসাইট বা অ্যাপ লাগলে দেখুন " : ". If you only need a website or an app, see "}
              <Link href={to("/futels-web")}>Futels Web</Link>{bn ? "।" : "."}
            </p>
          </div>
        </section>

        <section className="fdv-how" aria-labelledby="fdv-how-title" {...later(1300, 560)}>
          <div className="wrap fdv-two">
            <div>
              <h2 id="fdv-how-title">{bn ? "খাতা থেকে সফটওয়্যার, চার ধাপে" : "From ledger to software in four steps"}</h2>
              <ol>
                {STEPS.map((step) => (
                  <li key={step.title.en}>
                    <h3>{x(step.title)}</h3>
                    <p>{x(step.text)}</p>
                  </li>
                ))}
              </ol>
            </div>
            <div className="fdv-quote">
              <p className="fdv-quote-head"><b>{bn ? "কোটেশন" : "Quote"}</b><span aria-hidden="true">{bn ? "নমুনা" : "Sample"}</span></p>
              <p>{bn ? "কাজ শুরুর আগে যে কাগজটা পাবেন, তাতে লেখা থাকে:" : "The paper you get before any work starts says:"}</p>
              <dl>
                {QUOTE.map((row) => <div key={row.label.en}><dt>{x(row.label)}</dt><dd>{x(row.text)}</dd></div>)}
              </dl>
            </div>
          </div>
        </section>

        <section className="fdv-faq" aria-labelledby="fdv-faq-title" {...later(420, 300)}>
          <div className="wrap fdv-two">
            <div>
              <h2 id="fdv-faq-title">{bn ? "যা জানতে চাইতে পারেন" : "Questions you may have"}</h2>
              <GuideLink slug="futels-developer" lang={lang} />
            </div>
            <div className="fdv-answers">
              {FAQ.map((item) => (
                <details key={item.q.en}>
                  <summary>
                    {x(item.q)}
                    <span aria-hidden="true">
                      <svg viewBox="0 0 20 20" fill="none" width="16" height="16"><path d="M5 7.5l5 5 5-5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </span>
                  </summary>
                  <p>{x(item.a)}{item.link && <>{" "}<Link href={to(item.link.href)}>{x(item.link.label)}</Link></>}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <section id="contact" className="band band-dark fdv-contact" aria-labelledby="fdv-cta-title" {...later(270, 220)}>
        <Particles tone="dark" />
        <div className="wrap-narrow">
          <h2 id="fdv-cta-title"><span>{bn ? "খাতাটা দেখান," : "Show us the ledger."}</span> <span>{bn ? "সফটওয়্যার আমরা বানাই" : "We’ll build the software."}</span></h2>
          <p>{bn ? "এখন কীভাবে কাজ করেন আর কোন কাজে সময় বেশি যায়, লিখে পাঠান। চাইলে খাতার একটা পাতার ছবিও পরে পাঠাতে পারেন।" : "Write to us about how you work today and what takes the most time. You can send a photo of a page later if you like."}</p>
          <a className="pill pill-dark pill-lg" href={start} data-magnetic>{startLabel}</a>
        </div>
      </section>
      <SiteFooter lang={lang} product="Developer" icon="futels-developer" />
    </div>
  );
}
