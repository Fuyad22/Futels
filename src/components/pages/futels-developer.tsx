import type { CSSProperties } from "react";
import Link from "next/link";
import { MarketingMotion } from "@/components/marketing-motion";
import { ProductHero } from "@/components/product-hero";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { href, type Lang } from "@/lib/i18n";
import { PROJECT_INQUIRY_HREF } from "@/lib/products";
import "@/app/marketing.css";
import "@/app/marketing-futels-developer.css";

const order = (n: number) => ({ "--d": n }) as CSSProperties;
type Text = { en: string; bn: string };

// Icons are simple strokes on a 24×24 grid.
const BUILD: { title: Text; text: Text; icon: string }[] = [
  {
    title: { en: "Billing and invoices", bn: "বিল আর ইনভয়েস" },
    text: { en: "Make a bill in seconds, and see who has paid and who still owes.", bn: "কয়েক সেকেন্ডে বিল বানান, কে টাকা দিয়েছে আর কার বাকি আছে দেখুন।" },
    icon: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6",
  },
  {
    title: { en: "Stock", bn: "স্টক" },
    text: { en: "Know what’s in the shop or the warehouse, and get a warning before something runs out.", bn: "দোকান বা গুদামে কী আছে জানুন, কিছু ফুরিয়ে যাওয়ার আগেই সতর্কতা পান।" },
    icon: "M12 3 4 7v10l8 4 8-4V7l-8-4ZM4 7l8 4 8-4M12 11v10",
  },
  {
    title: { en: "Staff and salaries", bn: "কর্মী আর বেতন" },
    text: { en: "Attendance, leave and salary sheets in one place.", bn: "হাজিরা, ছুটি আর বেতনের হিসাব এক জায়গায়।" },
    icon: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM2 21a7 7 0 0 1 14 0M17 4a4 4 0 0 1 0 7M19 15a6 6 0 0 1 3 6",
  },
  {
    title: { en: "Reports", bn: "রিপোর্ট" },
    text: { en: "Sales, costs and profit for the day, the month or the year, without a calculator.", bn: "দিন, মাস বা বছরের বিক্রি, খরচ আর লাভ, ক্যালকুলেটর ছাড়াই।" },
    icon: "M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6",
  },
  {
    title: { en: "Customers and orders", bn: "ক্রেতা আর অর্ডার" },
    text: { en: "Every customer’s orders, dues and phone number, easy to find.", bn: "প্রতিটা ক্রেতার অর্ডার, বাকি আর ফোন নম্বর সহজেই খুঁজে পান।" },
    icon: "M5 4h14v16H5zM9 9h6M9 13h6M9 17h3",
  },
  {
    title: { en: "Your own AI tool", bn: "নিজস্ব AI টুল" },
    text: { en: "An assistant that answers from your own documents, or reads forms and types the data in for you.", bn: "আপনার নিজের কাগজপত্র থেকে উত্তর দেয় এমন সহকারী, বা ফর্ম পড়ে তথ্য তুলে দেয় এমন টুল।" },
    icon: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8ZM18.5 16l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7Z",
  },
];

const STEPS: { title: Text; text: Text }[] = [
  {
    title: { en: "Tell us how you work", bn: "কীভাবে কাজ করেন বলুন" },
    text: { en: "What your team does by hand today, and what takes the most time.", bn: "আপনার টিম এখন হাতে কী কী করে, আর কোন কাজে সবচেয়ে বেশি সময় যায়।" },
  },
  {
    title: { en: "We tell you the cost and the time", bn: "খরচ আর সময় জানিয়ে দিই" },
    text: { en: "A written quote before any work starts. No surprise bills later.", bn: "কাজ শুরুর আগেই লিখিত কোটেশন। পরে হঠাৎ কোনো বাড়তি বিল নেই।" },
  },
  {
    title: { en: "You see it as we build", bn: "বানানোর সময়ই দেখতে পান" },
    text: { en: "We show you the working software in small steps, so you can ask for changes early.", bn: "অল্প অল্প করে চালু সফটওয়্যার দেখাই, যাতে শুরুতেই বদল চাইতে পারেন।" },
  },
  {
    title: { en: "It goes live, and we stay", bn: "চালু হয়, আমরা পাশে থাকি" },
    text: { en: "We set it up, show your team how to use it, and fix problems afterwards.", bn: "আমরা সেটআপ করে দিই, আপনার টিমকে ব্যবহার শিখিয়ে দিই, আর পরে সমস্যা হলে ঠিক করি।" },
  },
];

const PROMISES: Text[] = [
  { en: "The cost in writing before we start", bn: "কাজ শুরুর আগে লিখিত খরচ" },
  { en: "Works on phones and computers", bn: "ফোন আর কম্পিউটার, দুটোতেই চলে" },
  { en: "In Bangla or English, whichever suits your team", bn: "বাংলা বা ইংরেজি, আপনার টিমের যেটাতে সুবিধা" },
  { en: "Your data stays yours, and you can take it out any time", bn: "আপনার তথ্য আপনারই থাকে, যখন খুশি নিয়ে যেতে পারবেন" },
  { en: "After it’s live, an optional monthly care plan covers hosting, backups and fixes", bn: "চালু হওয়ার পর চাইলে মাসিক কেয়ার প্ল্যানে হোস্টিং, ব্যাকআপ আর মেরামত আমরা দেখি" },
];

/** Futels Developer: custom software for a business, in Bangla (/futels-developer) or English (/en/futels-developer). */
export function FutelsDeveloperPage({ lang }: { lang: Lang }) {
  const bn = lang === "bn";
  const x = (text: Text) => (bn ? text.bn : text.en);
  const to = (path: string) => href(lang, path);
  const num = (n: number) => (bn ? n.toLocaleString("bn-BD") : String(n));
  return (
    <div className="futels-marketing" lang={lang}>
      <MarketingMotion />
      <SiteNav lang={lang} />
      <main id="top" className="band band-light legal-sec fw-page">
        <div className="wrap">
          <ProductHero
            guide={{ slug: "futels-developer", lang }}
            icon="futels-developer" name="Futels Developer" color="#d17f12"
            chip={bn ? "কাজ নিচ্ছি" : "Taking projects"} chipClass="chip-taking-projects"
            title={bn ? "আপনার কাজের ধরনে বানানো সফটওয়্যার" : "Software made for the way you work"}
            intro={bn
              ? "শুধু আপনার ব্যবসার জন্য একটা সফটওয়্যার দরকার? বিল, স্টক, কর্মী, রিপোর্ট, বা আপনার টিম এখন হাতে যা করে তার যেকোনোটা। কীভাবে কাজ করেন বলুন, শুরুর আগেই খরচ আর সময় জানিয়ে দেব।"
              : "Need a software tool made just for your business? Billing, stock, staff, reports or anything your team does by hand. Tell us how you work, and we’ll tell you the cost and the time before we start."}
          >
            <a className="pill pill-dark pill-lg" href={to(PROJECT_INQUIRY_HREF)}>{bn ? "কাজ শুরু করুন" : "Start a project"}</a>
            <Link className="pill pill-soft pill-lg" href={to("/work")}>{bn ? "আগের কাজ দেখুন" : "See past work"}</Link>
          </ProductHero>

          <section className="page-sec" aria-labelledby="dev-build-title">
            <h2 id="dev-build-title" className="fw-section-title" data-reveal>{bn ? "আপনার জন্য যা বানাতে পারি" : "What we can build for you"}</h2>
            <p className="fw-group-intro" data-reveal>
              {bn ? "এগুলো উদাহরণ। আপনার কাজ অন্যরকম হলে সেটাই বলুন।" : "These are examples. If your work is different, tell us about it."}
            </p>
            <div className="page-cards">
              {BUILD.map((item, i) => (
                <article key={item.title.en} className="sec-what-card page-card" data-reveal style={order(i % 3)}>
                  <span className="sec-what-icon page-card-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24"><path d={item.icon} /></svg>
                  </span>
                  <h3>{x(item.title)}</h3>
                  <p>{x(item.text)}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="fw-how" aria-labelledby="dev-how-title">
            <h2 id="dev-how-title" className="fw-section-title" data-reveal>{bn ? "কাজটা যেভাবে হয়" : "How it works"}</h2>
            <ol className="fw-steps">
              {STEPS.map((step, i) => (
                <li key={step.title.en} data-reveal style={order(i)}>
                  <span className="fw-step-num" aria-hidden="true">{num(i + 1)}</span>
                  <h3>{x(step.title)}</h3>
                  <p>{x(step.text)}</p>
                </li>
              ))}
            </ol>
          </section>

          <section className="page-sec page-split" aria-labelledby="dev-get-title" data-reveal>
            <div>
              <h2 id="dev-get-title" className="fw-section-title">{bn ? "আপনি যা পাবেন" : "What you get"}</h2>
              <p className="fw-group-intro">
                {bn
                  ? "Futels নতুন, তাই বড় বড় কথা না বলে যা করি তা-ই লিখেছি।"
                  : "Futels is new, so instead of big claims, this is simply what we do."}
              </p>
            </div>
            <ul className="page-ticks">
              {PROMISES.map((p) => <li key={p.en}>{x(p)}</li>)}
            </ul>
          </section>

          <section className="work-cta" aria-labelledby="dev-cta-title" data-reveal>
            <h2 id="dev-cta-title">{bn ? "আপনার কাজের কথা বলুন" : "Tell us about your project"}</h2>
            <p>
              {bn ? "কী দরকার লিখে পাঠান। শুধু ওয়েবসাইট বা অ্যাপ লাগলে দেখুন " : "Send us a message about what you need. If you only need a website or an app, see "}
              <Link href={to("/futels-web")}>Futels Web</Link>{bn ? "।" : "."}
            </p>
            <a className="pill pill-dark pill-lg" href={to(PROJECT_INQUIRY_HREF)}>{bn ? "কাজ শুরু করুন" : "Start a project"}</a>
          </section>
        </div>
      </main>
      <SiteFooter lang={lang} product="Developer" icon="futels-developer" />
    </div>
  );
}
