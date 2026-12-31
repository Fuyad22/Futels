import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import { Link } from "@/components/link";
import { MarketingMotion } from "@/components/marketing-motion";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { SOCIAL_LINKS } from "@/lib/social";
import { Particles } from "@/components/particles";
import { HeroFilm } from "@/components/hero-film";
import "@/app/marketing-scroll-frames.css";
import { ArrowRightIcon } from "@/components/icons";
import { PRODUCT_LINES, STATUS_LABEL, type Product } from "@/lib/products";
import { STORE_APPS } from "@/lib/store";
import { FOUNDER, founderPersonJsonLd } from "@/lib/founder";
import { href, isAppPage, translator, type Lang } from "@/lib/i18n";
import { later } from "@/lib/later";
import { siteUrl } from "@/lib/site-url";
import "@/app/marketing.css";
import "@/app/marketing-home.css";

const order = (n: number) => ({ "--d": n }) as CSSProperties;

/** The hero's 3D film (brand/home-3d), a loop: the glass tile turns through six products, opens into all nine tiles, and closes again. Wide for computers, a portrait crop for phones; `light` is the same film for slow internet. */
const HERO_FILM = {
  desktop: { video: "/media/home-hero/film-d.mp4", light: "/media/home-hero/film-d-light.mp4", first: "/media/home-hero/first-d.webp", last: "/media/home-hero/last-d.webp", width: 2160, height: 1350 },
  phone: { video: "/media/home-hero/film-p.mp4", light: "/media/home-hero/film-p-light.mp4", first: "/media/home-hero/first-p.webp", last: "/media/home-hero/last-p.webp", width: 1170, height: 1350 },
};
/** The products the tile turns through, in the film's order (SLIDES in brand/home-3d/home_anim.py). */
const HERO_FILM_PRODUCTS = ["ai", "agriculture", "education", "finance", "security", "climate"] as const;
const productLine = (key: Product["key"]) => PRODUCT_LINES.find((product) => product.key === key)!;

/** "Futels Education" as on the sub-brand's own logo: Futels in ink, the product name in grey. */
function Lockup({ name }: { name: string }) {
  const [first, ...rest] = name.split(" ");
  return rest.length ? <>{first} <span className="prod-sub">{rest.join(" ")}</span></> : <>{name}</>;
}

/** A card's link. It covers the whole card, so a click anywhere on the card opens it.
 * AI, Education and Climate need a plain <a> (see isAppPage). */
function CardLink({ to, children }: { to: string; children: ReactNode }) {
  const inside = <>{children} <ChevronRightIcon /></>;
  return isAppPage(to)
    ? <Link className="tool-link card-link" href={to}>{inside}</Link>
    : <a className="tool-link card-link" href={to}>{inside}</a>;
}

/** A card's label: what you can do with the product today. The apps marked "in development" are all online and free to use
 * (the Store lists them as free, early access), so the label says that. */
function Chip({ product: { key, status }, lang }: { product: Product; lang: Lang }) {
  const bn = lang === "bn";
  const free = key === "shield" ? (bn ? "ফ্রি অ্যাপ" : "Free app") : status === "in-development" && (bn ? "ফ্রি · শুরুর সংস্করণ" : "Free · early version");
  return <span className={`tool-chip chip-${free ? "in-development" : status}`}>{free || translator(lang)(STATUS_LABEL[status])}</span>;
}

/** A small card: the status, the name on one line, the text beside the product's icon, then its links. */
function SmallCard({ product, lang, delay, text, children }: { product: Product; lang: Lang; delay: number; text?: string; children: ReactNode }) {
  return (
    <article id={`product-${product.key}`} className="prod-card prod-small" data-reveal style={order(delay)}>
      <Chip product={product} lang={lang} />
      <h3 className="prod-name"><Lockup name={product.name} /></h3>
      <div className="prod-small-body">
        <p className="prod-desc">{text ?? translator(lang)(product.summary)}</p>
        {/* eslint-disable-next-line @next/next/no-img-element -- a small static SVG */}
        <img className="prod-icon" src={`/icons/products/futels-${product.key}.svg`} alt="" width={112} height={112} loading="lazy" />
      </div>
      <div className="prod-small-links">{children}</div>
    </article>
  );
}

// "Made for how Bangladesh works": the three things people here ask for first. `icon` is a line drawing on a 24 x 24 grid.
const POINTS = [
  { icon: "M4 5h16v11H9l-5 4zM8 9h8M8 12.5h5", title: "Bangla first.", text: "Guardians, farmers and learners see everything in Bangla, in plain everyday words." },
  { icon: "M7 3h10v18H7zM11 18h2", title: "Works on any phone.", text: "Futels Education and Futels AI open in your browser, with nothing to install." },
  { icon: "M12 3 4 6v6c0 5 3.5 8.5 8 10 4.5-1.5 8-5 8-10V6l-8-3ZM9 12l2.2 2.2L15.2 10", title: "Your data stays yours.", text: "Futels Shield keeps everything on your phone, and Futels Education lets you download your data any time." },
];

/** The homepage, in Bangla (/) or English (/en). */
export function HomePage({ lang }: { lang: Lang }) {
  const t = translator(lang);
  const to = (path: string) => href(lang, path);
  const bn = lang === "bn";
  const shield = STORE_APPS.find((app) => app.slug === "futels-shield");
  return (
    <div className="futels-marketing hm-page" lang={lang}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd(lang)).replace(/</g, "\\u003c") }}
      />
      <MarketingMotion />
      <SiteNav lang={lang} />

      <main id="top">
        {/* hero: the words, and a short looping 3D film beside them with the product's name under the tile (a still
            picture for reduced motion, data saver and very slow internet). */}
        <section id="hero" className="sx sx-top sx-film-hero" aria-label={t("Software for everyday work.")}>
          <div className="sx-stage">
            <HeroFilm {...HERO_FILM} names={HERO_FILM_PRODUCTS.map((key) => <Lockup key={key} name={productLine(key).name} />)} />
            <div className="sx-copy wrap">
              <div className="sx-beats">
                <div className="sx-beat sx-intro" data-on="">
                  <p className="hero-chip">
                    <span className="live-dot" aria-hidden="true" />
                    <span className="chip-studio">{t("Software company")}</span>
                    <span className="chip-sep" aria-hidden="true" />
                    {t("Made in Bangladesh")}
                  </p>
                  <h1 className="sx-title sx-h1">{t("Software for everyday work.")}</h1>
                  <p className="sx-text">{t("Ready-to-use software for schools, farms and businesses, and AI that understands Bangla, trained for your work.")}</p>
                  <div className="hero-ctas">
                    <a className="pill pill-dark pill-lg" href="#tools" data-magnetic>
                      {t("See our products")}
                      <ArrowRightIcon />
                    </a>
                    <a className="pill pill-soft pill-lg" href="#services" data-magnetic>{t("Get custom software")}</a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* the apps: two big cards, then four small ones, each with its app icon */}
        <section id="tools" className="band band-light hm-products" {...later(1510, 1060)}>
          <div className="wrap">
            <div className="hm-head" data-reveal>
              <h2>{t("Our products")}</h2>
              <p>{t("Every app here can be used today. Some are early versions, and the card says so.")}</p>
            </div>
            <div className="prod-main">
              {(["ai", "education"] as const).map((key, i) => {
                const product = productLine(key);
                return (
                  <article key={key} id={`product-${key}`} className="prod-card prod-big" data-reveal style={order(i)}>
                    <div className="prod-text">
                      <Chip product={product} lang={lang} />
                      <h3 className="prod-name"><Lockup name={product.name} /></h3>
                      <p className="prod-desc">{t(product.description)}</p>
                      <CardLink to={to(product.cta.href)}>{t(product.cta.label)}</CardLink>
                    </div>
                    {/* eslint-disable-next-line @next/next/no-img-element -- a small static SVG */}
                    <img className="prod-icon" src={`/icons/products/futels-${key}.svg`} alt="" width={160} height={160} loading="lazy" />
                  </article>
                );
              })}
            </div>
            <div className="prod-more">
              {(["agriculture", "climate", "shield", "finance"] as const).map((key, i) => {
                const product = productLine(key);
                return (
                  <SmallCard key={key} product={product} lang={lang} delay={i % 2} text={key === "shield" ? shield?.tagline[lang] : undefined}>
                    <CardLink to={to(product.cta.href)}>{t("Learn more")}<span className="sr-only">: {product.name}</span></CardLink>
                  </SmallCard>
                );
              })}
            </div>
          </div>
        </section>

        {/* made to order: the services, on the same cards */}
        <section id="services" className="band band-light hm-services" {...later(730, 550)}>
          <div className="wrap">
            <div className="hm-head" data-reveal>
              <h2>{t("Need software of your own?")} <span>{t("We build that too.")}</span></h2>
              <p>{t("If our ready-made apps don't fit your work, we can make software or AI just for your business.")}</p>
            </div>
            <div className="prod-more prod-three">
              {(["developer", "web", "security"] as const).map((key, i) => {
                const product = productLine(key);
                return (
                  <SmallCard key={key} product={product} lang={lang} delay={i}>
                    <CardLink to={to(product.cta.href)}>{t(product.cta.label)}</CardLink>
                    {product.more && <a className="tool-link" href={to(product.more.href)}>{t(product.more.label)} <ChevronRightIcon /></a>}
                  </SmallCard>
                );
              })}
            </div>
          </div>
        </section>

        {/* why Futels: a dark band across the page, with the country drawn in dots (brand/scripts/home_map.py) */}
        <section id="approach" className="hm-bd" aria-labelledby="approach-title" {...later(1010, 780)}>
          <div className="wrap hm-bd-grid">
            <h2 id="approach-title" data-reveal>{t("Made for how")} <span>{t("Bangladesh works.")}</span></h2>
            <ul>
              {POINTS.map(({ icon, title, text }, i) => (
                <li key={title} data-reveal style={order(i)}>
                  <span className="hm-bd-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d={icon} /></svg></span>
                  <h3>{t(title)}</h3>
                  <p>{t(text)}</p>
                </li>
              ))}
            </ul>
            {/* eslint-disable-next-line @next/next/no-img-element -- a static SVG */}
            <img className="hm-bd-map" src="/media/home/bangladesh.svg" alt={bn ? "ছোট ছোট বিন্দু দিয়ে আঁকা বাংলাদেশের মানচিত্র" : "A map of Bangladesh drawn in small dots"} width={608} height={834} loading="lazy" />
          </div>
          <p className="wrap hm-bd-credit">
            {t("Map borders:")} <a href="https://www.geoboundaries.org/" target="_blank" rel="noopener noreferrer">geoBoundaries</a>, CC BY 3.0 IGO
          </p>
        </section>

        {/* the founder, in one row that opens the founder page */}
        <section id="about" className="band band-light hm-about" {...later(280, 200)}>
          <div className="wrap">
            <div className="hm-founder" data-reveal>
              <Image src={FOUNDER.photo} alt={`${t(FOUNDER.name)}, ${t(FOUNDER.role)}, Futels`} width={300} height={300} sizes="150px" />
              <div className="hm-founder-name">
                <h2>{t(FOUNDER.name)}</h2>
                <p>{t(FOUNDER.role)}</p>
              </div>
              <p className="hm-founder-text">{t("Started Futels Technology to make simple, useful software for how people really work, beginning with schools, farmers and freelancers.")}</p>
              <Link className="pill pill-soft" href={to("/founder")}>{t("About the founder")}</Link>
            </div>
          </div>
        </section>

        {/* faq */}
        <section id="faq" className="band band-light hm-faq" {...later(540, 430)}>
          <div className="wrap faq-grid">
            <h2 data-reveal>{t("Questions people ask")}</h2>
            <div className="faq-list">
              {FAQ.map((item, i) => (
                <div key={item.q} data-reveal style={order(i)}>
                  <details className="faq-item">
                    <summary>
                      {t(item.q)}
                      <span className="faq-toggle" aria-hidden="true"><ChevronIcon /></span>
                    </summary>
                    <p className="faq-answer">{t(item.a)}</p>
                  </details>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* contact: a dark band across the page */}
        <section id="contact" className="band band-dark hm-contact" {...later(330, 300)}>
          <Particles tone="dark" />
          <div className="grain" aria-hidden="true" />
          <div className="wrap-narrow" data-reveal>
            <h2>{t("Talk to us.")}</h2>
            <p>{t("Need software, have a question, or want help with an app? Write to us.")}</p>
            <div className="hm-contact-ctas">
              <Link className="pill pill-dark pill-lg" href={to("/contact")} data-magnetic>{t("Send us a message")}</Link>
              <a className="pill pill-lg hm-ghost" href="mailto:support@futels.tech">support@futels.tech</a>
            </div>
            <p className="hm-contact-news">
              {t("Only want news about new apps?")} <Link href={to("/news#news-signup-title")}>{t("Sign up by email")}</Link>
            </p>
          </div>
        </section>
      </main>

      <SiteFooter lang={lang} big />
    </div>
  );
}

// Two more questions, about websites and clients abroad, are on /futels-web (WEB_FAQ in lib/web-services.ts).
const FAQ = [
  {
    q: "Which Futels products can I use today?",
    a: "All of them. Futels AI, Agriculture, Climate, Library and Shield are free. Futels Education is for schools and coaching centres: the first month is free, then it’s ৳1,000 a month, and it has free online courses too. Futels Security checks your website for free. With Futels Finance, Web and Developer, we do the work for you.",
  },
  {
    q: "Can Futels build something just for me?",
    a: "Yes. We build websites, web apps and mobile apps for businesses. Email support@futels.tech and tell us what you need and when you need it.",
  },
  {
    q: "How much does custom software cost?",
    a: "It depends on what it needs to do, so there’s no fixed price. Tell us about your project and we’ll send a written quote with the cost and the time, before any work starts. Asking is free. After it’s live, you can add a monthly care plan for hosting and fixes.",
  },
  {
    q: "Is Futels AI free?",
    a: "Yes, it’s free to try while it’s in early access. When paid plans start, they’ll be monthly subscriptions you can cancel any time. AI can make mistakes, so please check important answers.",
  },
  {
    q: "How do I get help with my account?",
    a: "Use the contact page and choose “Help with my account”, or email support@futels.tech from the email you signed up with.",
  },
];

function ChevronIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" width="16" height="16" aria-hidden="true">
      <path d="M5 7.5l5 5 5-5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ChevronRightIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" width="16" height="16" aria-hidden="true">
      <path d="M7.5 5l5 5-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// What search engines read about Futels: the site's name (shown above the address in results),
// who runs it and what it does. Only facts that are true today: no ratings, prices or street address.
function organizationJsonLd(lang: Lang) {
  const url = siteUrl();
  const t = translator(lang);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${url}/#website`,
        url,
        name: "Futels Technology",
        alternateName: ["Futels", "Futels: Future Intelligence Tools", "ফুটেলস"],
        inLanguage: ["en", "bn"],
        publisher: { "@id": `${url}/#organization` },
      },
      {
        "@type": "Organization",
        "@id": `${url}/#organization`,
        name: "Futels Technology",
        alternateName: ["Futels", "Futels: Future Intelligence Tools", "ফুটেলস টেকনোলজি"],
        url,
        logo: `${url}/icons/futels-512.png`,
        image: `${url}/opengraph-image.png`,
        email: "support@futels.tech",
        description:
          "Futels is a software company in Bangladesh making simple apps for freelancers, schools, farmers and small businesses, and building custom websites and apps.",
        address: { "@type": "PostalAddress", addressCountry: "BD" },
        areaServed: "Bangladesh",
        knowsAbout: ["Custom website development", "Web and mobile app development", "Education software", "Agriculture apps"],
        sameAs: SOCIAL_LINKS.map((link) => link.href),
        founder: { ...founderPersonJsonLd(url) },
        makesOffer: {
          "@type": "Offer",
          itemOffered: {
            "@type": "Service",
            name: "Custom websites, web apps and mobile apps",
            provider: { "@id": `${url}/#organization` },
            areaServed: "Bangladesh",
          },
        },
      },
      {
        "@type": "FAQPage",
        "@id": `${url}${lang === "en" ? "/en" : "/"}#faq`,
        inLanguage: lang,
        mainEntity: FAQ.map((item) => ({
          "@type": "Question",
          name: t(item.q),
          acceptedAnswer: { "@type": "Answer", text: t(item.a) },
        })),
      },
    ],
  };
}
