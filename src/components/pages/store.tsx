import type { ReactNode } from "react";
import { preload } from "react-dom";
import { Link } from "@/components/link";
import { ShelfTurn } from "@/components/shelf-turn";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { href, isAppPage, translator, type Lang } from "@/lib/i18n";
import { later } from "@/lib/later";
import { PROJECT_INQUIRY_HREF } from "@/lib/products";
import { siteUrl } from "@/lib/site-url";
import { STORE_ORIGIN, storeSiteLink } from "@/lib/store-host";
import { getAction, isFree, PAYMENTS_LIVE, priceLabel, sizeLabel, STORE_APPS, taka, type StoreApp } from "@/lib/store";
import "@/app/marketing.css";
import "@/app/marketing-store.css";

const PLATFORM_NAMES = { android: "Android", windows: "Windows", web: "Web" };

/** One to ten as words, the way people say how many apps there are. */
const COUNT = {
  en: ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"],
  bn: ["একটাও না", "একটা", "দুইটা", "তিনটা", "চারটা", "পাঁচটা", "ছয়টা", "সাতটা", "আটটা", "নয়টা", "দশটা"],
};
const count = (n: number, lang: Lang) => COUNT[lang][n] ?? n.toLocaleString(lang === "bn" ? "bn-BD" : "en-BD");
const upper = (text: string) => text[0].toUpperCase() + text.slice(1);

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
          operatingSystem: app.platforms.map((platform) => PLATFORM_NAMES[platform]).join(", "),
          inLanguage: ["bn", "en"],
          offers: { "@type": "Offer", price: String(app.priceBdt), priceCurrency: "BDT" },
          publisher: { "@type": "Organization", name: "Futels", url },
        },
      })),
    },
  };
}

function ActionLink({ to, className, children }: { to: string; className?: string; children: ReactNode }) {
  if (isAppPage(to)) return <Link className={className} href={to}>{children}</Link>;
  return <a className={className} href={to}>{children}</a>;
}

/** What stands on the shelf: a picture from brand/store-shelf, 1.3 places wide because its shadow is long. `place`: 0 is the first. */
function Picture({ name, place }: { name: string; place: number }) {
  const file = (width: number) => `/media/store/${name}-${width}.webp`;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- already in the sizes the page shows
    <img
      className="fst-photo" src={file(624)} srcSet={[416, 624, 832].map((width) => `${file(width)} ${width}w`).join(", ")}
      sizes="(min-width: 1184px) 378px, (min-width: 760px) 32vw, 64vw" alt="" width={416} height={370}
      loading={place < 4 ? "eager" : "lazy"} fetchPriority={place < 2 ? "high" : undefined} decoding="async"
    />
  );
}

/** One place on the shelf: what stands there, its price on the edge of the board, and its words under it. */
function Place({ id, name, page, picture, tag, line, facts, children }: {
  id?: string; name: string; page: string; picture: ReactNode; tag: string; line: string; facts: string[]; children: ReactNode;
}) {
  return (
    <li id={id} className="fst-place">
      {picture}
      <h2><ActionLink className="fst-name" to={page}>{name}</ActionLink></h2>
      <p className="fst-tag">{tag}</p>
      <p className="fst-line">{line}</p>
      <ul className="fst-facts">{facts.map((fact) => <li key={fact}>{fact}</li>)}</ul>
      <div className="fst-links">{children}</div>
    </li>
  );
}

function AppPlace({ app, place, lang, to }: { app: StoreApp; place: number; lang: Lang; to: (path: string) => string }) {
  const bn = lang === "bn";
  const action = getAction(app);
  const price = priceLabel(app, bn);
  const which = <span className="sr-only">: {app.name}</span>; // four buttons say "Download (APK)"
  return (
    <Place
      id={app.slug} name={app.name} page={to(app.page)} line={app.tagline[lang]}
      tag={isFree(app) ? (bn ? "ফ্রি" : "Free") : price.main}
      picture={app.photo
        ? <Picture name={app.slug.replace("futels-", "")} place={place} />
        // eslint-disable-next-line @next/next/no-img-element -- a small static SVG
        : <img className="fst-icon" src={`/icons/products/${app.slug}.svg`} alt="" width={96} height={96} loading="lazy" decoding="async" />}
      facts={[
        app.mb ? `${sizeLabel(app.mb, bn)}, ${app.needs[lang]}` : app.needs[lang],
        app.trial?.[lang] ?? "",
        app.yearlyBdt ? (bn ? `পুরো বছরে ${taka(app.yearlyBdt, bn)}` : `${taka(app.yearlyBdt, bn)} for a whole year`) : "",
        app.note?.[lang] ?? "",
        app.early ? (bn ? "শুরুর সময়" : "Early access") : "",
      ].filter(Boolean)}
    >
      <ActionLink className="pill pill-dark" to={to(action.href)}>{action.label[lang]}{which}</ActionLink>
      {app.more && <ActionLink className="fst-more" to={to(app.more.href)}>{app.more.label[lang]}{which}</ActionLink>}
    </Place>
  );
}

const ANDROID_STEPS = {
  en: [
    "Open the file. If your phone asks, allow installing from this source.",
    "Open the app. To update it later, press the update button inside it. If there is none, download the new file and install it over the old one.",
  ],
  bn: [
    "ফাইলটা খুলুন। ফোন জানতে চাইলে এই উৎস থেকে ইনস্টলের অনুমতি দিন।",
    "অ্যাপটা খুলুন। পরে আপডেট করতে অ্যাপের ভেতরের আপডেট বোতাম চাপুন। বোতাম না থাকলে নতুন ফাইল নামিয়ে আগেরটার ওপর ইনস্টল করুন।",
  ],
};
const WINDOWS_STEPS = {
  en: [
    "Press Download. The installer file is saved to your computer.",
    "Double-click it to run. If Windows shows “Windows protected your PC”, choose “More info”, then “Run anyway”.",
    "When it finishes, open the app from the Start menu.",
  ],
  bn: [
    "“নামান” চাপুন। ইনস্টলার ফাইলটা কম্পিউটারে নেমে যাবে।",
    "ফাইলটা দুবার ক্লিক করে চালান। উইন্ডোজ “Windows protected your PC” দেখালে “More info” চেপে “Run anyway” বেছে নিন।",
    "ইনস্টল শেষ হলে স্টার্ট মেনু থেকে অ্যাপটা খুলুন।",
  ],
};

/** Futels Store: the apps and software Futels gives away or sells, in Bangla (/store) or English (/en/store).
 * `origin`: set only when shown at store.futels.com (see lib/store-host.ts): every link out of the store then points to the main site. */
export function StorePage({ lang, origin }: { lang: Lang; origin?: string }) {
  const t = translator(lang);
  const bn = lang === "bn";
  const to = (path: string) => storeSiteLink(href(lang, path), origin);
  const paid = STORE_APPS.filter((app) => !isFree(app));
  const free = STORE_APPS.length - paid.length;
  const early = STORE_APPS.some((app) => app.early);
  // Files under /downloads are for people with a Futels account (see app/downloads); say so before they press the button.
  const names = STORE_APPS.filter((app) => app.get.href.startsWith("/downloads/")).map((app) => app.name);
  const login = names.length > 1 ? `${names.slice(0, -1).join(", ")} ${bn ? "আর" : "and"} ${names.at(-1)}` : names[0];
  preload("/media/store/board.webp", { as: "image", fetchPriority: "high" });
  return (
    <div className="futels-marketing fst-page" lang={lang}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(storeJsonLd(lang, Boolean(origin))).replace(/</g, "\\u003c") }}
      />
      <SiteNav lang={lang} origin={origin} />
      <main id="top" className="band band-light">
        <div className="wrap">
          <header className="fst-top">
            <h1>
              <span>{bn ? "Futels স্টোর" : "Futels Store"}</span>{" "}
              <span>{bn ? "সব অ্যাপ এক শেলফে" : "Every app on one shelf"}</span>
            </h1>
            <p>
              {bn
                ? `বাক্স যত বড়, নামাতে তত বেশি MB লাগে। যেগুলো কার্ডে, সেগুলো ব্রাউজারেই খোলে, কিছু নামাতে হয় না। ${count(STORE_APPS.length, lang)} অ্যাপের ${count(free, lang)}ই ফ্রি।`
                : `The bigger the box, the bigger the download. The ones on a card open in your browser, with nothing to download. ${upper(count(free, lang))} of the ${count(STORE_APPS.length, lang)} are free.`}
            </p>
          </header>

          <ul className="fst-shelf">
            {STORE_APPS.map((app, i) => <AppPlace key={app.slug} app={app} place={i} lang={lang} to={to} />)}
            <Place
              name={bn ? "নিজস্ব সফটওয়্যার" : "Custom software"} page={to("/futels-developer")} picture={<Picture name="order" place={STORE_APPS.length} />}
              tag={bn ? "অর্ডারে বানাই" : "Made to order"}
              line={bn ? "যা দরকার, শেলফে নেই? কী লাগবে বলুন, আমরা আপনার কাজের মতো করে বানিয়ে দেব।" : "What you need isn’t on the shelf? Tell us, and we build it around the way you work."}
              facts={[bn ? "খরচ আর সময় ঠিক করে তবেই শুরু" : "Cost and time agreed before we start"]}
            >
              <Link className="pill pill-dark" href={to(PROJECT_INQUIRY_HREF)}>{t("Start a project")}</Link>
              <Link className="fst-more" href={to("/futels-developer")}>{t("See Futels Developer")}</Link>
            </Place>
          </ul>
          <ShelfTurn />

          <div className="fst-help" {...later(870, 390)}>
            <section aria-labelledby="fst-install">
              <h2 id="fst-install">{bn ? "ফোনে ইনস্টল করব কীভাবে?" : "How do I install one on my phone?"}</h2>
              <ol>
                <li>
                  {bn ? "“নামান (APK)” চাপুন।" : "Tap Download (APK)."}{" "}
                  {login && (bn ? `${login} নামাতে আগে লগ ইন করতে হয়। Futels অ্যাকাউন্ট ফ্রি।` : `${login} ask you to log in first. A Futels account is free.`)}
                </li>
                {ANDROID_STEPS[lang].map((step) => <li key={step}>{step}</li>)}
              </ol>
              <p>
                {bn
                  ? "ফাইলগুলো প্লে স্টোর থেকে না, সরাসরি আমাদের কাছ থেকে আসে। তাই ফোন আগে সতর্ক করতে পারে। এটা স্বাভাবিক।"
                  : "The files come straight from us, not from the Play Store, so your phone may warn you first. That is normal."}{" "}
                <Link href={to("/docs/getting-started")}>{bn ? "ধাপে ধাপে গাইড" : "Step-by-step guide"}</Link>
              </p>
            </section>

            {STORE_APPS.some((app) => app.platforms.includes("windows")) && (
              <section aria-labelledby="fst-windows">
                <h2 id="fst-windows">{bn ? "কম্পিউটারে ইনস্টল করব কীভাবে?" : "How do I install one on my computer?"}</h2>
                <ol>{WINDOWS_STEPS[lang].map((step) => <li key={step}>{step}</li>)}</ol>
                <p>
                  {bn
                    ? "ফাইলটা আসল কি না দেখতে চাইলে অ্যাপের পাতায় দেওয়া SHA-256 কোডের সাথে মিলিয়ে নিন।"
                    : "To check that a file is the real one, compare it with the SHA-256 code on the app’s page."}
                </p>
              </section>
            )}

            {paid.length > 0 && (
              <section aria-labelledby="fst-paid">
                <h2 id="fst-paid">{bn ? "কোনটায় টাকা লাগে?" : "Which one costs money?"}</h2>
                {paid.map((app) => (
                  <p key={app.slug}>
                    {paid.length > 1 ? `${app.name}: ` : bn ? `শুধু ${app.name}: ` : `Only ${app.name}: `}
                    {app.trial && (bn ? `${app.trial.bn}, তারপর ` : `${app.trial.en.toLowerCase()}, then `)}
                    {bn ? `মাসে ${taka(app.priceBdt, bn)}` : `${taka(app.priceBdt, bn)} a month`}
                    {app.yearlyBdt && (bn ? ` অথবা বছরে ${taka(app.yearlyBdt, bn)}` : ` or ${taka(app.yearlyBdt, bn)} a year`)}{bn ? "।" : "."}
                  </p>
                ))}
                <p>
                  {bn
                    ? "যেকোনো সময় বাতিল করা যায়, আর যত দিনের টাকা দিয়েছেন তত দিন ব্যবহার করতে পারবেন।"
                    : "Cancel any time, and keep using it until the time you paid for ends."}{" "}
                  <Link href={to("/refund")}>{t("Refund policy")}</Link>
                </p>
                {!PAYMENTS_LIVE && (
                  <p>
                    {bn ? "অনলাইনে টাকা দেওয়া এখনো চালু হয়নি। টাকা দেওয়ার সময় হলে" : "Online payment isn’t switched on yet. When you are ready to pay,"}{" "}
                    <Link href={to("/contact?topic=product")}>{bn ? "আমাদের জানান" : "tell us"}</Link>{bn ? "।" : "."}
                  </p>
                )}
              </section>
            )}

            {early && (
              <section aria-labelledby="fst-early">
                <h2 id="fst-early">{bn ? "“শুরুর সময়” মানে কী?" : "What is “Early access”?"}</h2>
                <p>
                  {bn
                    ? "অ্যাপটা এখনই ব্যবহার করতে পারবেন, তবে এটার কাজ এখনো চলছে। কিছু ঠিকমতো না চললে বা কিছু কম মনে হলে জানান।"
                    : "You can use the app today, and we are still working on it. If something doesn’t work, or something is missing, tell us."}{" "}
                  <Link href={to("/contact")}>{t("Contact us")}</Link>
                </p>
              </section>
            )}
          </div>
        </div>
      </main>
      <SiteFooter lang={lang} origin={origin} product="Store" />
    </div>
  );
}
