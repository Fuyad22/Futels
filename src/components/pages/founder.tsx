import Image from "next/image";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { FOUNDER, founderPersonJsonLd } from "@/lib/founder";
import { href, translator, type Lang } from "@/lib/i18n";
import { PROJECT_INQUIRY_HREF } from "@/lib/products";
import { siteUrl } from "@/lib/site-url";
import "@/app/marketing.css";

const BUILDS = [
  { name: "Futels AI", href: "/futels-ai", note: "Chat, business writing, to-do lists from client feedback, and exam questions, in Bangla and English." },
  { name: "Futels Education", href: "/futels-education", note: "Tools for coaching centres and schools to run classes and track students." },
  { name: "Futels Agriculture", href: "/futels-agriculture", note: "A farmer app with a rice-leaf disease checker that works in the browser." },
  { name: "Futels Web", href: "/futels-web", note: "Custom websites and apps built for other businesses." },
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

/** The founder page, in English (/founder) or Bangla (/bn/founder). */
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
                {t("Fuyad Hassan is the founder and CEO of Futels Technology, a software company in Bangladesh. Fuyad Hassan is a full-stack and machine-learning developer who builds every Futels product, from design to deployment.")}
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
            <h2 id="founder-builds">{t("What Fuyad Hassan builds at Futels")}</h2>
            <ul className="founder-builds">
              {BUILDS.map((b) => (
                <li key={b.href}>
                  <a href={to(b.href)}>{b.name}</a>
                  <span>{t(b.note)}</span>
                </li>
              ))}
            </ul>
            <p>
              {t("Earlier projects, including a campus app and a live bus tracker, are on the")} <a href={to("/work")}>{t("Work page")}</a>.
            </p>
          </section>

          <section className="work-cta" aria-labelledby="founder-cta">
            <h2 id="founder-cta">{t("Work with Futels")}</h2>
            <p>{t("Need a website or an app? Tell us what you need and we’ll tell you the cost and how long it takes.")}</p>
            <a className="pill pill-dark pill-lg" href={to(PROJECT_INQUIRY_HREF)}>{t("Start a project")}</a>
            <p className="founder-contact">{t("Or write to")} <a href="mailto:support@futels.tech">support@futels.tech</a>.</p>
          </section>
        </div>
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}
