import { ArrowRightIcon } from "@/components/icons";
import { Link } from "@/components/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { href, translator, type Lang } from "@/lib/i18n";
import { later } from "@/lib/later";
import { UPCOMING_APPS, UPCOMING_STATUS, etaLabel, type UpcomingApp } from "@/lib/upcoming";
import "@/app/marketing.css";
import "@/app/marketing-upcoming.css";

function UpcomingCard({ app, lang }: { app: UpcomingApp; lang: Lang }) {
  const bn = lang === "bn";
  return (
    <article className="work-card upcoming-card" data-status={app.status}>
      <div className="upcoming-card-top">
        <span className="upcoming-icon">
          {/* eslint-disable-next-line @next/next/no-img-element -- a small static SVG; next/image adds nothing here */}
          <img src={`/icons/products/${app.icon}.svg`} alt="" width={56} height={56} loading="lazy" decoding="async" />
        </span>
        <span className="upcoming-eta">
          <span className="upcoming-eta-label">{bn ? "আনুমানিক" : "Expected"}</span>
          <time dateTime={app.eta}>{etaLabel(app.eta, bn)}</time>
        </span>
      </div>
      <h2 className="work-name">{app.name}</h2>
      <p className="upcoming-meta">
        {app.platform[lang]}
        <span className={`upcoming-status upcoming-status-${app.status}`}>{UPCOMING_STATUS[app.status][lang]}</span>
      </p>
      <p className="work-summary">{app.tagline[lang]}</p>
      <ul className="work-highlights">
        {app.points.map((point) => <li key={point.en}>{point[lang]}</li>)}
      </ul>
    </article>
  );
}

/** Apps Futels is building next, with estimated release months: Bangla at /upcoming, English at /en/upcoming. */
export function UpcomingPage({ lang }: { lang: Lang }) {
  const t = translator(lang);
  const bn = lang === "bn";
  const to = (path: string) => href(lang, path);
  return (
    <div className="futels-marketing" lang={lang}>
      <SiteNav lang={lang} />
      <main id="top" className="band band-light legal-sec">
        <div className="wrap">
          <header className="work-head upcoming-head">
            <p className="eyebrow">{bn ? "আসছে" : "Coming soon"}</p>
            <h1 className="legal-title">{bn ? "যে অ্যাপগুলো আসছে" : "Apps on the way"}</h1>
            <p className="legal-intro">
              {bn
                ? "Futels এখন যা বানাচ্ছে আর এরপর যা বানাবে। তারিখগুলো আমাদের আনুমানিক হিসাব: কাজের অগ্রগতি অনুযায়ী আগে-পরে হতে পারে, নামও বদলাতে পারে।"
                : "What Futels is building now, and what comes next. The dates are our best estimates: they can move as the work goes on, and names may change too."}
            </p>
          </header>

          <ol className="work-grid upcoming-grid" aria-label={bn ? "আসছে এমন অ্যাপ, আনুমানিক তারিখের ক্রমে" : "Upcoming apps, by expected date"}>
            {UPCOMING_APPS.map((app, i) => (
              <li key={app.name} {...(i > 2 ? later(380, 440) : {})}>
                <UpcomingCard app={app} lang={lang} />
              </li>
            ))}
          </ol>

          <section className="upcoming-cta" aria-labelledby="upcoming-next" {...later(270, 120)}>
            <h2 id="upcoming-next" className="fw-section-title">{bn ? "চালু হলে জানতে চান?" : "Want to know when they launch?"}</h2>
            <div>
            <p className="upcoming-note">
              {bn
                ? "নতুন অ্যাপ চালু হলে খবর পাতায় জানাই, আর সেটা স্টোরে চলে আসে। কোনো একটা অ্যাপ আগে দরকার, বা আপনার ব্যবসার মতো করে চান? আমাদের বলুন।"
                : "When an app launches, we post it on the news page and it moves to the Store. Need one of these sooner, or made to fit your business? Tell us."}
            </p>
            <div className="upcoming-cta-links">
              <Link className="pill pill-dark" href={to("/news")}>{bn ? "খবর দেখুন" : "Read the news"}</Link>
              <Link className="tool-link" href={to("/contact")}>
                {t("Contact us")} <ArrowRightIcon width="14" height="14" aria-hidden="true" />
              </Link>
              <Link className="tool-link" href={to("/store")}>
                {bn ? "এখনকার অ্যাপ দেখুন" : "See apps available now"} <ArrowRightIcon width="14" height="14" aria-hidden="true" />
              </Link>
            </div>
            </div>
          </section>
        </div>
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}
