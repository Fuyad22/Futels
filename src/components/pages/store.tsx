import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/icons";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { href, translator, type Lang } from "@/lib/i18n";
import { PROJECT_INQUIRY_HREF } from "@/lib/products";
import { siteUrl } from "@/lib/site-url";
import { STORE_ORIGIN, storeSiteLink } from "@/lib/store-host";
import { getAction, isFree, priceLabel, STORE_APPS, type StoreApp, type StorePlatform } from "@/lib/store";
import "@/app/marketing.css";
import "@/app/marketing-store.css";


// The other Futels apps (Education, AI, Agriculture) are separate apps, so they and files need a
// plain <a>; this app's own pages use next/link.
const isAppPage = (to: string) => to.startsWith("/") && !/^\/(futels-(education|ai|agriculture)|downloads)/.test(to);

function ActionLink({ to, className, children }: { to: string; className?: string; children: React.ReactNode }) {
  if (isAppPage(to)) return <Link className={className} href={to}>{children}</Link>;
  return <a className={className} href={to}>{children}</a>;
}

const FILTERS = [
  { id: "all", en: "All", bn: "সব" },
  { id: "free", en: "Free", bn: "ফ্রি" },
  { id: "paid", en: "Subscription", bn: "সাবস্ক্রিপশন" },
  { id: "android", en: "Android", bn: "অ্যান্ড্রয়েড" },
  { id: "windows", en: "Windows", bn: "উইন্ডোজ" },
  { id: "web", en: "Web", bn: "ওয়েব" },
] as const;

const PLATFORM_NAMES: Record<StorePlatform, { en: string; bn: string }> = {
  android: { en: "Android", bn: "অ্যান্ড্রয়েড" },
  windows: { en: "Windows", bn: "উইন্ডোজ" },
  web: { en: "web", bn: "ওয়েব" },
};

/** "Android app", "Windows app", "Android and web app", "Android, Windows and web app". */
function platformLabel(app: StoreApp, bn: boolean) {
  const names = app.platforms.map((platform) => PLATFORM_NAMES[platform][bn ? "bn" : "en"]);
  if (names.length === 1) return bn ? `${names[0]} অ্যাপ` : `${names[0][0].toUpperCase()}${names[0].slice(1)} app`;
  const last = names[names.length - 1];
  const rest = names.slice(0, -1).join(bn ? ", " : ", ");
  return bn ? `${rest} আর ${last} অ্যাপ` : `${rest} and ${last} app`;
}

function storeJsonLd(lang: Lang, onStoreHost: boolean) {
  const url = siteUrl();
  const bn = lang === "bn";
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: bn ? "Futels স্টোর" : "Futels Store",
    url: onStoreHost ? `${STORE_ORIGIN}${bn ? "" : "/en"}` : `${url}${bn ? "/store" : "/en/store"}`,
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
          operatingSystem: app.platforms.map((platform) => PLATFORM_NAMES[platform].en[0].toUpperCase() + PLATFORM_NAMES[platform].en.slice(1)).join(", "),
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
  // A click anywhere on the card opens the app. When the main button downloads a file, the card opens the
  // details or web page instead, so a stray click never starts a download.
  const cardOnMore = Boolean(action.download && app.more);
  const cardOnMain = !action.download;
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
      {!free && (app.trial || price.yearly) && (
        <p className="store-terms">{[app.trial?.[lang], price.yearly].filter(Boolean).join(" · ")}</p>
      )}
      <p className="work-summary">{app.tagline[lang]}</p>
      <ul className="work-highlights">
        {app.points.map((point) => <li key={point.en}>{point[lang]}</li>)}
      </ul>
      <p className="store-facts">{app.facts[lang]}</p>
      <div className="work-links store-actions">
        <ActionLink className={cardOnMain ? "pill pill-dark card-link" : "pill pill-dark"} to={to(action.href)}>
          {action.label[lang]}
        </ActionLink>
        {app.more && (
          <ActionLink className={cardOnMore ? "tool-link card-link" : "tool-link"} to={to(app.more.href)}>
            {app.more.label[lang]} <ArrowRightIcon width="14" height="14" aria-hidden="true" />
          </ActionLink>
        )}
      </div>
    </article>
  );
}

/** Futels Store: the apps and software Futels gives away or sells, in Bangla (/store) or English (/en/store). */
/** `origin`: set only when shown at store.futels.com (see lib/store-host.ts): every link out of the store then points to the main site. */
export function StorePage({ lang, origin }: { lang: Lang; origin?: string }) {
  const t = translator(lang);
  const bn = lang === "bn";
  const to = (path: string) => storeSiteLink(href(lang, path), origin);
  const hasPaid = STORE_APPS.some((app) => !isFree(app));
  // The Windows filter and install notes appear once there is a Windows app in the store.
  const hasWindows = STORE_APPS.some((app) => app.platforms.includes("windows"));
  const filters = FILTERS.filter((filter) => filter.id !== "windows" || hasWindows);
  const windowsSteps = bn
    ? [
        "“নামান” চাপুন। ইনস্টলার ফাইলটা কম্পিউটারে নেমে যাবে।",
        "ফাইলটা দুবার ক্লিক করে চালান। উইন্ডোজ “Windows protected your PC” দেখালে “More info” চেপে “Run anyway” বেছে নিন।",
        "ইনস্টল শেষ হলে স্টার্ট মেনু থেকে অ্যাপটা খুলুন।",
      ]
    : [
        "Press Download. The installer file is saved to your computer.",
        "Double-click it to run. If Windows shows “Windows protected your PC”, choose “More info”, then “Run anyway”.",
        "When it finishes, open the app from the Start menu.",
      ];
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
            {filters.map((filter, i) => (
              <input key={filter.id} type="radio" name="store-filter" id={`store-f-${filter.id}`} defaultChecked={i === 0} />
            ))}
            <div className="store-filters" role="group" aria-label={bn ? "ফিল্টার" : "Filter"}>
              {filters.map((filter) => (
                <label key={filter.id} htmlFor={`store-f-${filter.id}`}>{filter[lang]}</label>
              ))}
            </div>

            <div className="work-grid store-grid">
              {STORE_APPS.map((app) => <AppCard key={app.slug} app={app} lang={lang} origin={origin} />)}
              <article className="work-card store-custom">
                <div className="store-card-top">
                  <span className="store-icon">
                    {/* eslint-disable-next-line @next/next/no-img-element -- a small static SVG */}
                    <img src="/icons/products/futels-developer.svg" alt="" width={56} height={56} loading="lazy" decoding="async" />
                  </span>
                  <span className="store-price">{bn ? "আপনার জন্য বানানো" : "Made for you"}</span>
                </div>
                <h2 className="work-name">{bn ? "নিজস্ব সফটওয়্যার" : "Custom software"}</h2>
                <p className="work-summary">
                  {bn
                    ? "এখানে যা দরকার তা নেই? Futels Developer আপনার কাজের ধরন মেনে সফটওয়্যার বানায়। কী লাগবে বলুন, খরচ আর সময় আমরা জানিয়ে দেব।"
                    : "Can’t find what you need here? Futels Developer builds software made to fit how you work. Tell us what you need, and we’ll tell you the cost and the time."}
                </p>
                <ul className="work-highlights">
                  <li>{bn ? "বিল, স্টক আর কর্মীর হিসাব" : "Billing, stock and staff records"}</li>
                  <li>{bn ? "আপনার কাজের রিপোর্ট" : "Reports on your own work"}</li>
                  <li>{bn ? "আপনার ব্যবসার জন্য নিজস্ব AI টুল" : "An AI tool of your own"}</li>
                </ul>
                <div className="store-custom-actions">
                  <Link className="pill pill-dark" href={to(PROJECT_INQUIRY_HREF)}>{t("Start a project")}</Link>
                  <Link className="tool-link card-link" href={to("/futels-developer")}>{t("See Futels Developer")} <span aria-hidden="true">→</span></Link>
                </div>
              </article>
            </div>

            {!hasPaid && (
              <p className="store-empty" role="status">
                {bn ? "সাবস্ক্রিপশনের অ্যাপ এখনো নেই। যোগ হলে এখানেই দেখতে পাবেন।" : "No subscription apps yet. When we add one, you’ll see it here."}
              </p>
            )}
          </div>

          <section className="store-info store-panel" aria-labelledby="store-paid">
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

          {hasWindows && (
            <section className="store-info" aria-labelledby="store-windows">
              <h2 id="store-windows" className="fw-section-title">
                {bn ? "উইন্ডোজ অ্যাপ ইনস্টল করার নিয়ম" : "Installing a Windows app"}
              </h2>
              <ol className="fw-steps store-steps">
                {windowsSteps.map((step, i) => (
                  <li key={step}>
                    <span className="fw-step-num" aria-hidden="true">{t(String(i + 1))}</span>
                    <p>{step}</p>
                  </li>
                ))}
              </ol>
              <p className="store-info-text">
                {bn
                  ? "নতুন অ্যাপে উইন্ডোজ এই সতর্কতা দেখাতে পারে। ফাইলটা ঠিক আছে কি না মিলিয়ে দেখতে চাইলে অ্যাপের পাতায় দেওয়া SHA-256 কোডের সাথে মিলিয়ে নিন।"
                  : "Windows can show this warning for newer apps. To check a file is the real one, compare it with the SHA-256 code on the app’s page."}
              </p>
            </section>
          )}
        </div>
      </main>
      <SiteFooter lang={lang} origin={origin} product="Store" />
    </div>
  );
}
