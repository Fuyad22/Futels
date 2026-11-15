import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/icons";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { href, translator, type Lang } from "@/lib/i18n";
import { PROJECT_INQUIRY_HREF } from "@/lib/products";
import { siteUrl } from "@/lib/site-url";
import { STORE_ORIGIN, storeSiteLink } from "@/lib/store-host";
import { getAction, isFree, priceLabel, STORE_APPS, type StoreApp } from "@/lib/store";
import "@/app/marketing.css";


// The other Futels apps (Education, AI, Agriculture) are separate apps, so they and files need a
// plain <a>; this app's own pages use next/link.
const isAppPage = (to: string) => to.startsWith("/") && !/^\/(futels-(education|ai|agriculture)|downloads)/.test(to);

function ActionLink({ to, download, className, children }: { to: string; download?: boolean; className?: string; children: React.ReactNode }) {
  if (isAppPage(to)) return <Link className={className} href={to}>{children}</Link>;
  return <a className={className} href={to} {...(download ? { download: true } : {})}>{children}</a>;
}

const FILTERS = [
  { id: "all", en: "All", bn: "সব" },
  { id: "free", en: "Free", bn: "ফ্রি" },
  { id: "paid", en: "Subscription", bn: "সাবস্ক্রিপশন" },
  { id: "android", en: "Android", bn: "অ্যান্ড্রয়েড" },
  { id: "web", en: "Web", bn: "ওয়েব" },
] as const;

function platformLabel(app: StoreApp, bn: boolean) {
  const android = app.platforms.includes("android");
  const web = app.platforms.includes("web");
  if (android && web) return bn ? "অ্যান্ড্রয়েড আর ওয়েব অ্যাপ" : "Android and web app";
  if (android) return bn ? "অ্যান্ড্রয়েড অ্যাপ" : "Android app";
  return bn ? "ওয়েব অ্যাপ" : "Web app";
}

function storeJsonLd(lang: Lang, onStoreHost: boolean) {
  const url = siteUrl();
  const bn = lang === "bn";
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: bn ? "Futels স্টোর" : "Futels Store",
    url: onStoreHost ? `${STORE_ORIGIN}${bn ? "/bn" : ""}` : `${url}${bn ? "/bn/store" : "/store"}`,
    isPartOf: { "@id": `${url}/#website` },
    mainEntity: {
      "@type": "ItemList",
      itemListElement: STORE_APPS.map((app, i) => ({
        "@type": "ListItem",
        position: i + 1,
        item: {
          "@type": "SoftwareApplication",
          name: app.name,
          description: app.tagline[lang],
          applicationCategory: "UtilitiesApplication",
          operatingSystem: app.platforms.includes("android") ? "Android" : "Web",
          inLanguage: ["bn", "en"],
          offers: { "@type": "Offer", price: String(app.priceBdt), priceCurrency: "BDT" },
          publisher: { "@type": "Organization", name: "Futels", url },
        },
      })),
    },
  };
}

function AppCard({ app, lang, origin }: { app: StoreApp; lang: Lang; origin?: string }) {
  const bn = lang === "bn";
  const action = getAction(app);
  const to = (path: string) => storeSiteLink(href(lang, path), origin);
  const free = isFree(app);
  const price = priceLabel(app, bn);
  return (
    <article id={app.slug} className="work-card store-card" data-price={free ? "free" : "paid"} data-platforms={app.platforms.join(" ")}>
      <div className="store-card-top">
        {/* The product's own icon (public/icons/products, drawn in brand/app-icons): the same one the Android app wears. */}
        <span className="store-icon">
          {/* eslint-disable-next-line @next/next/no-img-element -- a small static SVG; next/image adds nothing here */}
          <img src={`/icons/products/${app.slug}.svg`} alt="" width={56} height={56} loading="lazy" decoding="async" />
        </span>
        <span className={`store-price${free ? " store-price-free" : ""}`} title={price.yearly}>{free ? (bn ? "ফ্রি" : "Free") : price.main}</span>
      </div>
      <h2 className="work-name">{app.name}</h2>
      <p className="store-meta">
        {platformLabel(app, bn)}
        {app.early && <span className="store-early">{bn ? "শুরুর সময়" : "Early access"}</span>}
      </p>
      <p className="work-summary">{app.tagline[lang]}</p>
      <ul className="work-highlights">
        {app.points.map((point) => <li key={point.en}>{point[lang]}</li>)}
      </ul>
      <p className="store-facts">{app.facts[lang]}</p>
      <div className="work-links store-actions">
        <ActionLink className="pill pill-dark" to={to(action.href)} download={action.download}>
          {action.label[lang]}
        </ActionLink>
        {app.more && (
          <ActionLink className="tool-link" to={to(app.more.href)}>
            {app.more.label[lang]} <ArrowRightIcon width="14" height="14" aria-hidden="true" />
          </ActionLink>
        )}
      </div>
    </article>
  );
}

/** Futels Store: the apps and software Futels gives away or sells, in English (/store) or Bangla (/bn/store). */
/** `origin`: set only when shown at store.futels.com (see lib/store-host.ts): every link out of the store then points to the main site. */
export function StorePage({ lang, origin }: { lang: Lang; origin?: string }) {
  const t = translator(lang);
  const bn = lang === "bn";
  const to = (path: string) => storeSiteLink(href(lang, path), origin);
  const hasPaid = STORE_APPS.some((app) => !isFree(app));
  const installSteps = bn
    ? [
        "“নামান” চাপুন। ফাইলটা আপনার ফোনে নেমে যাবে।",
        "ফাইলটা খুলুন। ফোন জানতে চাইলে এই উৎস থেকে ইনস্টলের অনুমতি দিন।",
        "অ্যাপ খুলে ব্যবহার শুরু করুন। পরে আপডেট করতে অ্যাপের ভেতরে আপডেটের বোতাম থাকলে সেটা চাপুন। না থাকলে নতুন ফাইলটা নামিয়ে আগেরটার ওপর ইনস্টল করুন।",
      ]
    : [
        "Tap Download. The file saves to your phone.",
        "Open the file. If your phone asks, allow installing from this source.",
        "Open the app and start using it. To update later, tap the update button inside the app if it has one. If not, download the new file and install it over the old one.",
      ];
  return (
    <div className="futels-marketing" lang={lang}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(storeJsonLd(lang, Boolean(origin))).replace(/</g, "\\u003c") }}
      />
      <SiteNav lang={lang} origin={origin} />
      <main id="top" className="band band-light legal-sec">
        <div className="wrap">
          <header className="work-head app-hero store-hero">
            <div className="app-hero-text">
            <p className="eyebrow">{bn ? "Futels স্টোর" : "Futels Store"}</p>
            <h1 className="legal-title">{bn ? "Futels-এর অ্যাপ আর সফটওয়্যার" : "Apps and software from Futels"}</h1>
            <p className="legal-intro">
              {bn
                ? "আমাদের অ্যাপ নামান, টুল ব্যবহার করুন। ফ্রি অ্যাপে কোনো টাকা লাগে না। টাকার অ্যাপ মাসিক সাবস্ক্রিপশনে চলে, সাবস্ক্রাইব করার আগেই দাম দেখানো থাকে।"
                : "Download our apps and open our tools. Free ones cost nothing. Paid ones are monthly subscriptions, and show their price before you subscribe."}
            </p>
            </div>
            {/* The real app icons, arranged like a phone's home screen (decoration only). */}
            <div className="store-icons" aria-hidden="true">
              {STORE_APPS.map((app, i) => (
                // eslint-disable-next-line @next/next/no-img-element -- small static SVGs
                <img key={app.slug} src={`/icons/products/${app.slug}.svg`} alt="" width={96} height={96} style={{ "--n": i } as CSSProperties} />
              ))}
            </div>
          </header>

          {/* The filter works without JavaScript: the radio buttons sit before the cards, and the
              stylesheet hides the cards that don't match the chosen one. */}
          <div className="store">
            {FILTERS.map((filter, i) => (
              <input key={filter.id} type="radio" name="store-filter" id={`store-f-${filter.id}`} defaultChecked={i === 0} />
            ))}
            <div className="store-filters" role="group" aria-label={bn ? "ফিল্টার" : "Filter"}>
              {FILTERS.map((filter) => (
                <label key={filter.id} htmlFor={`store-f-${filter.id}`}>{filter[lang]}</label>
              ))}
            </div>

            <div className="work-grid store-grid">
              {STORE_APPS.map((app) => <AppCard key={app.slug} app={app} lang={lang} origin={origin} />)}
            </div>

            {!hasPaid && (
              <p className="store-empty" role="status">
                {bn ? "সাবস্ক্রিপশনের অ্যাপ এখনো নেই। যোগ হলে এখানেই দেখতে পাবেন।" : "No subscription apps yet. When we add one, you’ll see it here."}
              </p>
            )}
          </div>

          <section className="store-info" aria-labelledby="store-paid">
            <h2 id="store-paid" className="fw-section-title">{bn ? "সাবস্ক্রিপশন" : "Subscriptions"}</h2>
            <p className="store-info-text">
              {bn
                ? "আমাদের টাকার অ্যাপ চলবে সাবস্ক্রিপশনে, মাসিক বা বার্ষিক। যেকোনো সময় বাতিল করা যাবে, আর যে মেয়াদের টাকা দিয়েছেন তার শেষ পর্যন্ত ব্যবহার করতে পারবেন। প্রতিটার দাম আগেই লেখা থাকবে, সঙ্গে টাকা ফেরতের নিয়ম। অনলাইনে টাকা নেওয়ার ব্যবস্থা এখনো চালু হয়নি। ততদিন “সাবস্ক্রাইব করুন” চাপলে আমরা আপনার অনুরোধ পাই, আর নিজে থেকে যোগাযোগ করি।"
                : "Our paid apps are subscriptions, monthly or yearly. You can cancel any time and keep using the app until the end of the period you’ve paid for. Each one shows its price up front, along with how refunds work. Online payment isn’t switched on yet: until then, “Subscribe” sends us a request and we get in touch."}{" "}
              <Link href={to("/refund")}>{t("Refund policy")}</Link>
            </p>
          </section>

          <section className="store-info" aria-labelledby="store-install">
            <h2 id="store-install" className="fw-section-title">
              {bn ? "অ্যান্ড্রয়েড অ্যাপ (APK) ইনস্টল করার নিয়ম" : "Installing an Android app (APK)"}
            </h2>
            <ol className="fw-steps store-steps">
              {installSteps.map((step, i) => (
                <li key={step}>
                  <span className="fw-step-num" aria-hidden="true">{t(String(i + 1))}</span>
                  <p>{step}</p>
                </li>
              ))}
            </ol>
            <p className="store-info-text">
              {bn
                ? "এগুলো প্লে স্টোরের বাইরের সরাসরি ফাইল, তাই ইনস্টলের আগে ফোন সতর্ক করতে পারে। প্লে স্টোরের বাইরের অ্যাপে এটা স্বাভাবিক।"
                : "These are direct files, not from the Play Store, so your phone may show a warning before installing. That’s normal for apps outside the Play Store."}
            </p>
          </section>

          <section className="work-cta" aria-labelledby="store-cta">
            <h2 id="store-cta">{t("Need custom software?")}</h2>
            <p>
              {bn
                ? "Futels Developer আপনার কাজের ধরন মেনে নিজস্ব সফটওয়্যার বানায়। কী লাগবে বলুন, খরচ আর সময় আমরা জানিয়ে দেব।"
                : "Futels Developer builds custom software tools, made to fit how you work. Tell us what you need, and we’ll tell you the cost and the time."}
            </p>
            <Link className="pill pill-dark pill-lg" href={to(PROJECT_INQUIRY_HREF)}>{t("Start a project")}</Link>
          </section>
        </div>
      </main>
      <SiteFooter lang={lang} origin={origin} />
    </div>
  );
}
