import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { SignupForm } from "@/components/signup-form";
import { MarketingMotion } from "@/components/marketing-motion";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { SOCIAL_LINKS } from "@/lib/social";
import { Particles } from "@/components/particles";
import { PaymentCard } from "@/components/payment-card";
import { RiceLeaf } from "@/components/rice-leaf";
import { ArrowRightIcon, CapIcon, CardIcon, CheckIcon, CodeIcon, LeafIcon, ShieldIcon, SparkleIcon } from "@/components/icons";
import { PRODUCT_LINES, STATUS_LABEL, type Product } from "@/lib/products";
import { FOUNDER, founderPersonJsonLd } from "@/lib/founder";
import { href, translator, type Lang } from "@/lib/i18n";
import { siteUrl } from "@/lib/site-url";
import "@/app/marketing.css";

const order = (n: number) => ({ "--d": n }) as CSSProperties;

const INTRO =
  "We make apps and websites for real, everyday jobs: running a class and collecting fees, checking on a rice crop, writing in Bangla and English. We also build custom websites and apps for other businesses.";

/** The homepage, in English (/) or Bangla (/bn). */
export function HomePage({ lang }: { lang: Lang }) {
  const t = translator(lang);
  const to = (path: string) => href(lang, path);
  return (
    <div className="futels-marketing" lang={lang}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd(lang)).replace(/</g, "\\u003c") }}
      />
      <MarketingMotion />
      <SiteNav lang={lang} />

      <main id="top">
        {/* hero */}
        <section className="band band-light hero-sec">
          <Particles />
          <div className="wrap hero-center">
            <p className="hero-chip">
              <span className="live-dot" aria-hidden="true" />
              <span className="chip-studio">{t("Software company")}</span>
              <span className="chip-sep" aria-hidden="true" />
              {t("Made in Bangladesh")}
            </p>
            <h1 className="hero-title">
              <span className="line"><span>{t("Software for")}</span></span>{" "}
              <span className="line"><span>{t("everyday work.")}</span></span>
            </h1>
            <p className="hero-sub">{t("Apps for freelancers, schools, farmers and small businesses, plus custom websites and apps built to order.")}</p>
            <div className="hero-ctas">
              <a className="pill pill-dark pill-lg" href="#tools" data-magnetic>
                {t("See our products")}
                <ArrowRightIcon />
              </a>
              <a className="pill pill-soft pill-lg" href={to("/contact")} data-magnetic>{t("Contact us")}</a>
            </div>
          </div>
        </section>

        {/* what Futels does */}
        <section className="band band-light intro-sec" aria-label={t("What Futels does")}>
          <div className="wrap">
            <p className="big-statement">
              {t(INTRO).split(" ").map((word, i) => (
                <span key={i} className="word" style={{ "--i": i } as CSSProperties}>
                  {word}{" "}
                </span>
              ))}
            </p>
          </div>
        </section>

        {/* products: store-style cards */}
        <section id="tools" className="band band-light tools-sec">
          <div className="wrap">
            <div className="section-head" data-reveal>
              <p className="eyebrow">{t("Products")}</p>
              <h2>{t("What we make.")}</h2>
              <p className="section-sub">{t("Some of these you can open today, others are still being built. Each card says which.")}</p>
            </div>

            <div className="tools-grid">
              {PRODUCT_LINES.map((product, i) => (
                <article key={product.key} id={product.href.split("#")[1]} className="tool-card" data-reveal style={order(i)}>
                  <div className="tool-media" aria-hidden="true">
                    <span className={`tool-chip chip-${product.status}`}>{t(STATUS_LABEL[product.status])}</span>
                    <ProductArt kind={product.key} lang={lang} />
                  </div>
                  <div className="tool-body">
                    <h3 className="tool-name">{product.name}</h3>
                    <p className="tool-desc">{t(product.description)}</p>
                    <div className="tool-links">
                      <a className="tool-link" href={to(product.cta.href)}>{t(product.cta.label)} <ChevronRightIcon /></a>
                      {product.more && <a className="tool-link" href={to(product.more.href)}>{t(product.more.label)} <ChevronRightIcon /></a>}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* approach */}
        <section id="approach" className="band band-light pad">
          <div className="wrap">
            <div className="section-head" data-reveal>
              <p className="eyebrow">{t("How we work")}</p>
              <h2>{t("Simple apps that are")} <span className="accent">{t("easy to use.")}</span></h2>
            </div>
            <div className="principles">
              <div data-reveal style={order(0)}>
                <div className="principle-card">
                  <div className="p-illo p-narrow" aria-hidden="true"><span /><span /><span /><span /></div>
                  <div className="principle-word">{t("One job each.")}</div>
                  <p className="principle-copy">{t("Every app solves one problem, so you can learn it in a few minutes.")}</p>
                </div>
              </div>
              <div data-reveal style={order(1)}>
                <div className="principle-card">
                  <div className="p-illo p-ship" aria-hidden="true"><span className="track" /><span className="box" /><span className="flag" /></div>
                  <div className="principle-word">{t("Early and often.")}</div>
                  <p className="principle-copy">{t("We release early versions, listen to the people using them, and improve what they ask for.")}</p>
                </div>
              </div>
              <div data-reveal style={order(2)}>
                <div className="principle-card">
                  <div className="p-illo p-prune" aria-hidden="true"><span /><span className="cut" /><span /><span className="cut" /></div>
                  <div className="principle-word">{t("Nothing extra.")}</div>
                  <p className="principle-copy">{t("Features nobody uses get removed, so the apps stay quick and clear.")}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* about: founders (hidden until real founder details are in FOUNDERS) */}
        {SHOW_ABOUT && (
          <section id="about" className="band band-light pad about-sec">
            <div className="wrap">
              <div className="section-head" data-reveal>
                <p className="eyebrow">{t("Team")}</p>
                <h2>{t("Who’s building Futels.")}</h2>
                <p className="section-sub">{t("Futels is run by its founder and built in Bangladesh.")}</p>
              </div>
              <div className={TEAM.length === 1 ? "founders is-solo" : "founders"}>
                {TEAM.map((member, i) => (
                  <article key={member.name} className="founder-card" data-reveal style={order(i)}>
                    <div className="member-photo">
                      {member.photo ? (
                        <Image
                          src={member.photo}
                          alt={`${t(member.name)}, ${t(member.role)}, Futels`}
                          fill
                          sizes="(max-width: 640px) 100vw, 300px"
                        />
                      ) : (
                        <span className="avatar-initials" aria-hidden="true">{initialsOf(member.name)}</span>
                      )}
                    </div>
                    <div className="member-body">
                      <h3 className="founder-name"><a href={to("/founder")}>{t(member.name)}</a></h3>
                      <p className="founder-role mono">{t(member.role)}</p>
                      {member.education && <p className="founder-edu">{t(member.education)}</p>}
                      <p className="founder-bio">{t(member.bio)}</p>
                      {member.links && (
                        <div className="founder-links">
                          {member.links.map((link) => (
                            <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer" className="founder-link">
                              {link.label}
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* build log */}
        <section id="log" className="band band-light pad log-sec">
          <div className="wrap">
            <div className="section-head" data-reveal>
              <p className="eyebrow">{t("Progress")}</p>
              <h2>{t("What we’ve done so far.")}</h2>
            </div>
            <div className="log">
              <div className="log-entry" data-reveal style={order(0)}>
                <div className="log-date mono">{t("2026–09")}</div>
                <div className="log-title">{t("Company founded")}</div>
                <div className="log-body">{t("Started Futels Technology in Bangladesh and planned the first apps and services.")}</div>
              </div>
              <div className="log-entry" data-reveal style={order(1)}>
                <div className="log-date mono">{t("2026–10")}</div>
                <div className="log-title">{t("Product lineup set")}</div>
                <div className="log-body">{t("Added Futels AI, Education, Developer, Agriculture and Security to the plan. Futels Developer started taking client projects.")}</div>
              </div>
              <div className="log-entry current" data-reveal style={order(2)}>
                <div className="log-date mono">{t("2026–10")}</div>
                <div className="log-title">{t("First apps online")}</div>
                <div className="log-body">{t("Early versions of Futels Education, Futels AI and the Futels Agriculture farmer app are online, with some features opening soon. Accounts with email checks and two-step login are ready for the beta.")}</div>
              </div>
              <div className="log-entry upcoming" data-reveal style={order(3)}>
                <div className="log-date mono">{t("Next")}</div>
                <div className="log-title">{t("More features")}</div>
                <div className="log-body">{t("More features in Futels AI, Futels Education and Futels Agriculture switch on, and we fix what early users tell us.")}</div>
              </div>
            </div>
            <p className="log-more"><Link className="tool-link" href={to("/news")}>{t("Read all news")} <ChevronRightIcon /></Link></p>
          </div>
        </section>

        {/* faq */}
        <section id="faq" className="band band-light pad faq-sec">
          <div className="wrap faq-grid">
            <div className="section-head" data-reveal>
              <p className="eyebrow">{t("Questions")}</p>
              <h2>{t("Common questions.")}</h2>
            </div>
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

        {/* contact: dark stage */}
        <section id="contact" className="stage-wrap">
          <div className="band band-dark stage stage-contact">
            <Particles tone="dark" />
            <div className="grain" aria-hidden="true" />
            <div className="wrap-narrow statement-wrap" data-reveal>
              <p className="eyebrow">{t("Get in touch")}</p>
              <h2 className="contact-title">{t("Talk to us.")}</h2>
              <p className="contact-sub">
                {t("Want early access to a new Futels product? Leave your email and we’ll tell you when it opens. Need a website or app built, or have a question?")}{" "}
                <a href={to("/contact")}>{t("Send us a message")}</a>.
              </p>
              <SignupForm lang={lang} />
              <p className="signup-note">{t("We won’t share your email or send spam. Or write to us directly at")} <a href="mailto:support@futels.tech">support@futels.tech</a>.</p>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter lang={lang} />
    </div>
  );
}

// Team section. To add someone: put their photo in public/team/ (portrait or
// square, at least 800px wide) and add an entry below. One person gets a wide
// side-by-side card; two or more share a grid. SHOW_ABOUT hides the whole section
// (remove the "/#about" Team links from the nav and footer too if you hide it).
const SHOW_ABOUT = true;

type TeamMember = {
  name: string;
  role: string;
  education?: string;
  bio: string;
  photo?: string;
  links?: { label: string; href: string }[];
};

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

const TEAM: TeamMember[] = [FOUNDER];

const FAQ = [
  {
    q: "Which Futels products can I use today?",
    a: "Futels Developer is taking website and app projects now. Early versions of Futels Education, Futels AI and Futels Agriculture are online, and some of their features are still being switched on. Futels Finance and Futels Security are planned.",
  },
  {
    q: "Can Futels build something custom for me?",
    a: "Yes. Through Futels Developer we take on a small number of website, web app and mobile app projects. Email support@futels.tech with what you need and a rough timeline.",
  },
  {
    q: "How much does a website or app cost?",
    a: "It depends on what it needs to do, so we don't publish one price. Tell us about your project on the contact page and we'll reply with a written quote, the cost and the time it takes, before any work starts. Asking for a quote is free.",
  },
  {
    q: "Do you work with clients outside Bangladesh?",
    a: "Yes. We're based in Bangladesh and work online, so we can take on projects from anywhere. We write and talk in English and Bangla.",
  },
  {
    q: "Can you improve the website I already have?",
    a: "Yes, that's Futels Web: making a site work on phones, load faster, show up in search and measure visitors. Send us the link and what you'd like to be better.",
  },
  {
    q: "Is Futels AI free?",
    a: "Futels AI is in early access and free to try. Check important answers before you use them, because AI can make mistakes.",
  },
  {
    q: "How do I get help with my account?",
    a: "Use the contact page and choose “Help with my account”, or email support@futels.tech from the address you signed up with.",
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

// Small illustrations for the product-line cards (decorative; the card text carries the meaning).
function ProductArt({ kind, lang }: { kind: Product["key"]; lang: Lang }) {
  const t = translator(lang);
  if (kind === "finance") {
    return (
      <div className="art art-fin">
        <div className="fin-stage">
          <PaymentCard />
          <div className="fin-receipt">
            <div className="fin-row">
              <span className="fin-label">{t("Payment")}</span>
              <span className="fin-status">
                <span className="fin-pending">{t("Processing")}</span>
                <span className="fin-done"><CheckIcon /> {t("Succeeded")}</span>
              </span>
            </div>
            <div className="fin-amount">&#2547; 4,500.00</div>
            <div className="fin-methods">
              <span><CardIcon /> {t("Card")}</span>
              <span>{t("Mobile wallet")}</span>
            </div>
          </div>
        </div>
        <div className="fin-flow">
          <span className="fin-wire"><span className="fin-pulse" /></span>
          <code className="fin-api">POST /v1/payments</code>
        </div>
      </div>
    );
  }
  if (kind === "ai") {
    return (
      <div className="art art-ai">
        <div className="art-thread">
          <span /><span /><span />
        </div>
        <span className="art-spark"><SparkleIcon /></span>
        <div className="art-list">
          <span className="art-item"><CheckIcon /> {t("Bigger logo")}</span>
          <span className="art-item"><CheckIcon /> {t("Navy, not blue")}</span>
          <span className="art-item"><CheckIcon /> {t("Send Friday")}</span>
        </div>
      </div>
    );
  }
  if (kind === "education") {
    return (
      <div className="art art-edu">
        <span className="edu-card"><CapIcon /> {t("Online courses")}</span>
        <span className="edu-card"><SparkleIcon /> {t("Classes & marks")}</span>
        <span className="edu-card"><CheckIcon /> {t("Fees & receipts")}</span>
      </div>
    );
  }
  if (kind === "web") {
    return (
      <div className="art art-web">
        <div className="web-devices" aria-hidden="true">
          <span className="web-desktop"><span className="web-bar" /><span className="web-line" /><span className="web-line short" /></span>
          <span className="web-phone"><span className="web-line" /><span className="web-line short" /></span>
        </div>
        <div className="art-list">
          <span className="art-item"><CheckIcon /> {t("Fits every screen")}</span>
          <span className="art-item"><CheckIcon /> {t("Loads fast")}</span>
          <span className="art-item"><CheckIcon /> {t("Found on Google")}</span>
        </div>
      </div>
    );
  }
  if (kind === "agriculture") {
    return (
      <div className="art art-agri">
        <RiceLeaf />
        <div className="agri-chips">
          <span className="agri-chip agri-found"><LeafIcon /> {t("Rice disease guide")}</span>
          <span className="agri-chip">{t("Weather · Prices · Advice")}</span>
        </div>
      </div>
    );
  }
  if (kind === "security") {
    return (
      <div className="art art-sec">
        <span className="sec-shield"><ShieldIcon /></span>
        <div className="art-list sec-list">
          <span className="art-item"><CheckIcon /> {t("HTTPS everywhere")}</span>
          <span className="art-item"><CheckIcon /> {t("Logins locked down")}</span>
          <span className="art-item"><CheckIcon /> {t("Headers hardened")}</span>
        </div>
      </div>
    );
  }
  return (
    <div className="art art-dev">
      <div className="pf-bar"><span /><span /><span /></div>
      <code className="dev-code">
        <span><i className="c-key">const</i> app = <i className="c-fn">build</i>(idea)</span>
        <span><i className="c-fn">test</i>(app)</span>
        <span><i className="c-fn">ship</i>(app)<b className="dev-caret" /></span>
      </code>
      <span className="dev-ok"><CodeIcon /> {t("Deployed")}</span>
    </div>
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
        name: "Futels",
        alternateName: ["Futels: Future Intelligence Tools", "Futels Technology", "ফুটেলস"],
        inLanguage: ["en", "bn"],
        publisher: { "@id": `${url}/#organization` },
      },
      {
        "@type": "Organization",
        "@id": `${url}/#organization`,
        name: "Futels",
        alternateName: ["Futels Technology", "Futels: Future Intelligence Tools", "ফুটেলস টেকনোলজি"],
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
        "@id": `${url}${lang === "bn" ? "/bn" : ""}/#faq`,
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
