import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { SignupForm } from "@/components/signup-form";
import { MarketingMotion } from "@/components/marketing-motion";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { SOCIAL_LINKS } from "@/lib/social";
import { Particles } from "@/components/particles";
import { ScrollFrames } from "@/components/scroll-frames";
import { PaymentCard } from "@/components/payment-card";
import { RiceLeaf } from "@/components/rice-leaf";
import { ArrowRightIcon, CapIcon, CardIcon, CheckIcon, CodeIcon, LeafIcon, ShieldIcon, SparkleIcon } from "@/components/icons";
import { PRODUCT_LINES, STATUS_LABEL, type Product } from "@/lib/products";
import { STORE_APPS } from "@/lib/store";
import { FOUNDER, founderPersonJsonLd } from "@/lib/founder";
import { href, translator, type Lang } from "@/lib/i18n";
import { siteUrl } from "@/lib/site-url";
import "@/app/marketing.css";
import "@/app/marketing-home.css";

const order = (n: number) => ({ "--d": n }) as CSSProperties;

// The home page leads with the two main products, each shown with its app icon.
const MAIN_PRODUCTS = [{ key: "ai" }, { key: "education" }] as const;
/** The hero scene: wide frames for computers, portrait crops for phones; the products in the order the tile shows them. */
const HOME_FRAMES = {
  desktop: { path: "/media/home-scroll/d", count: 210, width: 1920, height: 1200 },
  phone: { path: "/media/home-scroll/p", count: 105, width: 936, height: 1080 },
};
const HOME_SCENE_PRODUCTS = ["ai", "agriculture", "education", "finance", "web", "security", "climate"] as const;
/** Each product's line appears as its symbol swaps in, edge-on (frame 28 + 22 per product, of 210); the closing line at frame 182. */
const HOME_CUTOFFS = [0, ...HOME_SCENE_PRODUCTS.map((_, i) => (27 + 22 * i) / 209), 181 / 209];
const productLine = (key: Product["key"]) => PRODUCT_LINES.find((product) => product.key === key)!;

/** "Futels Education" as on the sub-brand's own logo: Futels in ink, the product name in grey. */
function Lockup({ name }: { name: string }) {
  const [first, ...rest] = name.split(" ");
  return rest.length ? <>{first} <span className="prod-sub">{rest.join(" ")}</span></> : <>{name}</>;
}

/** A smaller product card: status on top, the name on one line, the text beside the app's big icon, then the links. */
function ProductSmall({ id, icon, name, chip, chipClass, text, links, delay }: {
  id?: string; icon: string; name: string; chip: string; chipClass: string; text: string;
  links: { href: string; label: string; internal?: boolean }[]; delay: number;
}) {
  return (
    <article id={id} className="prod-card prod-small" data-reveal style={order(delay)}>
      <span className={`tool-chip ${chipClass}`}>{chip}</span>
      <h3 className="prod-name"><Lockup name={name} /></h3>
      <div className="prod-small-body">
        <p className="prod-desc">{text}</p>
        {/* eslint-disable-next-line @next/next/no-img-element -- a small static SVG */}
        <img className="prod-icon" src={`/icons/products/${icon}.svg`} alt="" width={112} height={112} loading="lazy" />
      </div>
      <div className="prod-small-links">
        {/* The first link covers the whole card (card-link), so a click anywhere on the card opens it. */}
        {links.map((link, i) =>
          link.internal ? (
            <Link key={link.href} className={i === 0 ? "tool-link card-link" : "tool-link"} href={link.href}>{link.label} <ChevronRightIcon /></Link>
          ) : (
            <a key={link.href} className={i === 0 ? "tool-link card-link" : "tool-link"} href={link.href}>{link.label} <ChevronRightIcon /></a>
          ),
        )}
      </div>
    </article>
  );
}

const INTRO = "Software products and AI, made in Bangladesh.";
const INTRO_MORE =
  "We build our own software, like Futels Education and Futels Finance, and train AI that understands Bangla. If your business needs its own software or AI, we build that too.";

/** The homepage, in English (/) or Bangla (/bn). */
export function HomePage({ lang }: { lang: Lang }) {
  const t = translator(lang);
  const to = (path: string) => href(lang, path);
  const bn = lang === "bn";
  const shield = STORE_APPS.find((app) => app.slug === "futels-shield");
  const more = bn ? "বিস্তারিত দেখুন" : "Learn more";
  // What a card says about its product. The apps marked "in development" are all online and free to use
  // (the Store lists them as free, early access), so the card says that instead of "in development".
  const chipOf = (product: Product) =>
    product.status !== "in-development"
      ? t(STATUS_LABEL[product.status])
      : product.key === "security"
        ? (bn ? "ফ্রি চেক" : "Free check")
        : (bn ? "ফ্রি · শুরুর সংস্করণ" : "Free · early version");
  return (
    <div className="futels-marketing" lang={lang}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd(lang)).replace(/</g, "\\u003c") }}
      />
      <MarketingMotion />
      <SiteNav lang={lang} />

      <main id="top">
        {/* hero: the 3D scene. A glass tile turns through the Futels mark and seven products as you scroll, then
            settles into a cluster of all seven (Blender frames, brand/home-3d). "See our products" skips past it. */}
        <ScrollFrames
          id="hero"
          className="sx-top sx-home"
          label={bn ? "Futels-এর প্রোডাক্টগুলো, ছোট অ্যানিমেশনে" : "Futels products, as a short animation"}
          desktop={HOME_FRAMES.desktop}
          phone={HOME_FRAMES.phone}
          cutoffs={HOME_CUTOFFS}
          intro={
            <>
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
                <a className="pill pill-soft pill-lg" href={to("/contact")} data-magnetic>{t("Contact us")}</a>
              </div>
            </>
          }
          beats={[
            ...HOME_SCENE_PRODUCTS.map((key) => {
              const product = productLine(key);
              return { title: product.name, text: t(product.description), icon: `/icons/products/futels-${key}.svg` };
            }),
            bn
              ? { title: "সব তৈরি বাংলাদেশে, আপনার কাজের জন্য।", text: "নিচে প্রতিটা প্রোডাক্টের বিস্তারিত দেখুন।" }
              : { title: "All made in Bangladesh, for your work.", text: "See each product in detail below." },
          ]}
          cta={{ label: t("See our products"), href: "#tools" }}
        />

        {/* what Futels does */}
        <section className="band band-light intro-sec" aria-label={t("What Futels does")}>
          <div className="wrap intro-grid">
            <div>
              <p className="big-statement" data-reveal>{t(INTRO)}</p>
              <p className="intro-more" data-reveal style={order(1)}>{t(INTRO_MORE)}</p>
            </div>
            {/* Something to try right here: the free website check opens with this address checked. */}
            <form className="try-check try-card" action={to("/futels-security")} method="get" data-reveal style={order(2)}>
              <p className="try-brand">
                {/* eslint-disable-next-line @next/next/no-img-element -- a small static SVG */}
                <img src="/icons/products/futels-security.svg" alt="" width={44} height={44} loading="lazy" />
                <span>Futels <span className="prod-sub">Security</span></span>
                <span className="tool-chip chip-in-development">{bn ? "ফ্রি চেক" : "Free check"}</span>
              </p>
              <label htmlFor="try-url" className="try-label">{t("Try it: is your website safe?")}</label>
              <div className="try-row">
                <input id="try-url" name="url" type="text" inputMode="url" autoComplete="url" placeholder="yourshop.com" required maxLength={200} />
                <button type="submit" className="pill pill-dark">{t("Check free")}</button>
              </div>
              <p className="try-note">{bn ? "দশ সেকেন্ডের মতো লাগে। কোনো অ্যাকাউন্ট লাগবে না।" : "Takes about ten seconds. No sign-up."}</p>
            </form>
          </div>
        </section>

        {/* products: store-style cards */}
        <section id="tools" className="band band-light tools-sec">
          <div className="wrap">
            <div className="section-head" data-reveal>
              <p className="eyebrow">{t("Products")}</p>
              <h2>{t("Our products")}</h2>
              <p className="section-sub">{bn ? "এখানকার সব অ্যাপ আজই ব্যবহার করা যায়। কয়েকটা এখনো শুরুর সংস্করণ, কার্ডেই লেখা আছে।" : "Every app here can be used today. Some are early versions, and the card says so."}</p>
            </div>

            {/* The two main products, each with its app icon */}
            <div className="prod-main">
              {MAIN_PRODUCTS.map(({ key }, i) => {
                const product = productLine(key);
                return (
                  <article key={key} id={product.href.split("#")[1]} className="prod-card prod-big" data-reveal style={order(i)}>
                    <div className="prod-text">
                      <span className={`tool-chip chip-${product.status}`}>{chipOf(product)}</span>
                      <h3 className="prod-name"><Lockup name={product.name} /></h3>
                      <p className="prod-desc">{t(product.description)}</p>
                      <a className="tool-link card-link" href={to(product.cta.href)}>{t(product.cta.label)} <ChevronRightIcon /></a>
                    </div>
                    {/* eslint-disable-next-line @next/next/no-img-element -- a small static SVG (the product's app icon) */}
                    <img className="prod-icon prod-icon-big" src={`/icons/products/futels-${key}.svg`} alt="" width={160} height={160} />
                  </article>
                );
              })}
            </div>

            {/* Apps and the planning service: four identical cards, two by two */}
            <div className="prod-more prod-more-four">
              <ProductSmall
                id="product-agriculture" icon="futels-agriculture" delay={2}
                name={productLine("agriculture").name}
                chip={chipOf(productLine("agriculture"))} chipClass="chip-in-development"
                text={t(productLine("agriculture").summary)}
                links={[{ href: to(productLine("agriculture").cta.href), label: more }]}
              />
              <ProductSmall
                id="product-climate" icon="futels-climate" delay={3}
                name={productLine("climate").name}
                chip={chipOf(productLine("climate"))} chipClass="chip-in-development"
                text={t(productLine("climate").summary)}
                links={[{ href: to(productLine("climate").cta.href), label: more, internal: true }]}
              />
              {shield && (
                <ProductSmall
                  icon="futels-shield" delay={4} name={shield.name}
                  chip={bn ? "ফ্রি অ্যাপ" : "Free app"} chipClass="chip-in-development"
                  text={shield.tagline[lang]}
                  links={[{ href: to("/futels-shield"), label: more, internal: true }]}
                />
              )}
              <ProductSmall
                id="product-finance" icon="futels-finance" delay={5}
                name={productLine("finance").name}
                chip={t(STATUS_LABEL[productLine("finance").status])} chipClass={`chip-${productLine("finance").status}`}
                text={t(productLine("finance").summary)}
                links={[{ href: to(productLine("finance").cta.href), label: more }]}
              />
            </div>

            {/* Services: the same cards, with their own icons */}
            <h3 className="prod-services-title" data-reveal>{t("Services")}</h3>
            <div className="prod-more prod-services-cards">
              {(["developer", "web", "security"] as const).map((key, i) => {
                const product = productLine(key);
                return (
                  <ProductSmall
                    key={key} id={product.href.split("#")[1]} icon={`futels-${key}`} delay={i + 6}
                    name={product.name}
                    chip={chipOf(product)} chipClass={`chip-${product.status}`}
                    text={t(product.summary)}
                    links={[
                      { href: to(product.cta.href), label: t(product.cta.label) },
                      ...(product.more ? [{ href: to(product.more.href), label: t(product.more.label) }] : []),
                    ]}
                  />
                );
              })}
            </div>
          </div>
        </section>

        {/* approach */}
        <section id="approach" className="band band-light pad">
          <div className="wrap">
            <div className="section-head" data-reveal>
              <p className="eyebrow">{t("Why Futels")}</p>
              <h2>{t("Made for how")} <span className="accent">{t("Bangladesh works.")}</span></h2>
            </div>
            <div className="principles">
              <div data-reveal style={order(0)}>
                <div className="principle-card">
                  <span className="principle-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4zM8 9h8M8 12.5h5" /></svg></span>
                  <div className="principle-word">{t("Bangla first.")}</div>
                  <p className="principle-copy">{t("Guardians, farmers and learners see everything in Bangla, in plain everyday words.")}</p>
                </div>
              </div>
              <div data-reveal style={order(1)}>
                <div className="principle-card">
                  <span className="principle-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 3h10v18H7zM11 18h2" /></svg></span>
                  <div className="principle-word">{t("Works on any phone.")}</div>
                  <p className="principle-copy">{t("Futels Education and Futels AI open in your browser, with nothing to install.")}</p>
                </div>
              </div>
              <div data-reveal style={order(2)}>
                <div className="principle-card">
                  <span className="principle-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3 4 6v6c0 5 3.5 8.5 8 10 4.5-1.5 8-5 8-10V6l-8-3ZM9 12l2.2 2.2L15.2 10" /></svg></span>
                  <div className="principle-word">{t("Your data stays yours.")}</div>
                  <p className="principle-copy">{t("Futels Shield keeps everything on your phone, and Futels Education lets you download your data any time.")}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* about: founders (hidden until real founder details are in FOUNDERS) */}
        {SHOW_ABOUT && (
          <section id="about" className="band band-light pad about-sec">
            <div className="wrap split-grid">
              <div className="section-head" data-reveal>
                <p className="eyebrow">{t("Team")}</p>
                <h2>{t("Who’s behind Futels")}</h2>
                <p className="section-sub">{t("Futels is run by its founder, here in Bangladesh.")}</p>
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
                      <h3 className="founder-name"><a className="card-link" href={to("/founder")}>{t(member.name)}</a></h3>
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
              <h2>{t("Our progress so far")}</h2>
            </div>
            <div className="log">
              <div className="log-entry" data-reveal style={order(0)}>
                <div className="log-date">{t("September 2026")}</div>
                <div className="log-title">{t("Company founded")}</div>
                <div className="log-body">{t("Futels Technology started in Bangladesh, with a plan for the first apps and services.")}</div>
              </div>
              <div className="log-entry" data-reveal style={order(1)}>
                <div className="log-date">{t("October 2026")}</div>
                <div className="log-title">{t("First apps online")}</div>
                <div className="log-body">{t("Early versions of Futels Education, Futels AI and the Futels Agriculture farmer app went online. Accounts with email checks and two-step login are ready.")}</div>
              </div>
              <div className="log-entry current" data-reveal style={order(2)}>
                <div className="log-date">{t("November 2026")}</div>
                <div className="log-title">{t("Futels Shield and the Store")}</div>
                <div className="log-body">{t("Futels Shield, our scam-protection app, came out, and the Futels Store opened with all our apps in one place.")}</div>
              </div>
              <div className="log-entry upcoming" data-reveal style={order(3)}>
                <div className="log-date">{t("Next")}</div>
                <div className="log-title">{t("More features")}</div>
                <div className="log-body">{t("More features are coming to Futels AI, Education and Agriculture, and we’re fixing what early users tell us.")}</div>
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
              <h2>{t("Questions people ask")}</h2>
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
                {t("Want to know when a new Futels app opens? Leave your email below. Need custom software for your business, or have a question?")}{" "}
                <a href={to("/contact")}>{t("Send us a message")}</a>.
              </p>
              <SignupForm lang={lang} />
              <p className="signup-note">{t("We won’t share your email or send spam. You can also write to us at")} <a href="mailto:support@futels.tech">support@futels.tech</a>.</p>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter lang={lang} big />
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
    a: "Futels Developer is taking website and app projects now. Early versions of Futels Education, Futels AI and Futels Agriculture are online, and more features are on the way. Futels Finance and Futels Security are planned.",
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
    q: "Do you work with clients outside Bangladesh?",
    a: "Yes. We work online, so we can work with you from anywhere. We speak English and Bangla.",
  },
  {
    q: "Can you improve the website I already have?",
    a: "Yes, that’s Futels Web. We make websites work on phones, load faster and show up on Google. Send us the link and tell us what you’d like to fix.",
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
