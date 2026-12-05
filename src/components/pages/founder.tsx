import Image from "next/image";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { FOUNDER, founderPersonJsonLd } from "@/lib/founder";
import { href, translator, type Lang } from "@/lib/i18n";
import { PROJECT_INQUIRY_HREF } from "@/lib/products";
import { siteUrl } from "@/lib/site-url";
import "@/app/marketing.css";
import "@/app/marketing-founder.css";

const BUILDS = [
  { name: "Futels AI", icon: "futels-ai", href: "/futels-ai", note: "Chat, writing help, to-do lists and exam questions, in Bangla and English." },
  { name: "Futels Education", icon: "futels-education", href: "/futels-education", note: "Attendance, fees and results for schools and coaching centres." },
  { name: "Futels Agriculture", icon: "futels-agriculture", href: "/futels-agriculture", note: "A farmer app that can check a rice leaf for disease from a photo." },
  { name: "Futels Web", icon: "futels-web", href: "/futels-web", note: "Websites and apps built for other businesses." },
];

function profileJsonLd() {
  const url = siteUrl();
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfilePage",
        "@id": `${url}/founder#profile`,
        url: `${url}/founder`,
        name: `${FOUNDER.name}, ${FOUNDER.role} of ${FOUNDER.company}`,
        isPartOf: { "@id": `${url}/#website` },
        about: { "@id": `${url}/founder#person` },
        mainEntity: { "@id": `${url}/founder#person` },
      },
      founderPersonJsonLd(url),
      { "@type": "Organization", "@id": `${url}/#organization`, name: "Futels", url },
    ],
  };
}

/** The founder page, in Bangla (/founder) or English (/en/founder). */
export function FounderPage({ lang }: { lang: Lang }) {
  const t = translator(lang);
  const to = (path: string) => href(lang, path);
  const name = t(FOUNDER.name);
  return (
    <div className="futels-marketing" lang={lang}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(profileJsonLd()).replace(/</g, "\\u003c") }}
      />
      <SiteNav lang={lang} />
      <main id="top" className="band band-light legal-sec">
        <div className="wrap">
          <header className="founder-hero">
            <div className="founder-portrait">
              <Image
                src={FOUNDER.photo}
                alt={`${name}, ${t(FOUNDER.role)}, ${FOUNDER.company}`}
                fill
                priority
                sizes="(max-width: 640px) 100vw, 320px"
              />
            </div>
            <div>
              <p className="eyebrow">{t("Founder & CEO")}</p>
              <h1 className="legal-title">{name}</h1>
              <p className="legal-intro">
                {t("Fuyad Hassan started Futels Technology, a software company in Bangladesh, and runs it as CEO. A full-stack and machine-learning developer who designs, builds and launches every Futels product.")}
              </p>
              <ul className="founder-facts">
                <li><span>{t("Role")}</span>{t(FOUNDER.role)}, {FOUNDER.company}</li>
                <li><span>{t("Education")}</span>{t(FOUNDER.education)}</li>
                <li><span>{t("Based in")}</span>{t("Bangladesh")}</li>
              </ul>
              <div className="founder-links">
                {FOUNDER.links.map((link) => (
                  <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer me" className="founder-link">
                    {link.label}
                  </a>
                ))}
              </div>
            </div>
          </header>

          <section className="legal-body founder-section" aria-labelledby="founder-why">
            <h2 id="founder-why">{t("Why Futels")}</h2>
            <p>{t(FOUNDER.bio)}</p>
          </section>

          <section className="legal-body founder-section" aria-labelledby="founder-builds">
            <h2 id="founder-builds">{t("What’s being built at Futels")}</h2>
            <ul className="founder-builds">
              {BUILDS.map((b) => (
                <li key={b.href}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- a small static SVG */}
                  <img src={`/icons/products/${b.icon}.svg`} alt="" width={56} height={56} loading="lazy" />
                  <div>
                    {/* card-link covers the whole card, so a click anywhere on it opens the product */}
                    <a className="card-link" href={to(b.href)}>{b.name}</a>
                    <span>{t(b.note)}</span>
                  </div>
                </li>
              ))}
            </ul>
            <p>
              {t("See earlier projects, like a campus app and a live bus tracker, on the")} <a href={to("/work")}>{t("Work page")}</a>.
            </p>
          </section>

          <section className="work-cta" aria-labelledby="founder-cta">
            <h2 id="founder-cta">{t("Work with Futels")}</h2>
            <p>{t("Need a software tool made for your work? Tell us what you need, and we’ll tell you the cost and the time.")}</p>
            <a className="pill pill-dark pill-lg" href={to(PROJECT_INQUIRY_HREF)}>{t("Start a project")}</a>
            <p className="founder-contact">{t("Or write to")} <a href="mailto:support@futels.tech">support@futels.tech</a>.</p>
            <p className="founder-contact">{t("Write to the founder directly:")} <a href="mailto:fuyad@futels.com">fuyad@futels.com</a></p>
          </section>
        </div>
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}
