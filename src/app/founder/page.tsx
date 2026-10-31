import Image from "next/image";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { FOUNDER, founderPersonJsonLd } from "@/lib/founder";
import { PROJECT_INQUIRY_HREF } from "@/lib/products";
import { pageMetadata } from "@/lib/seo";
import { siteUrl } from "@/lib/site-url";
import "../marketing.css";

export const metadata = {
  ...pageMetadata({
    path: "/founder",
    title: "Fuyad Hassan, Founder & CEO",
    description:
      "Fuyad Hassan is the founder and CEO of Futels Technology, a software company in Bangladesh. A full-stack and machine-learning developer who builds every Futels product.",
  }),
};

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

export default function FounderPage() {
  return (
    <div className="futels-marketing">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(profileJsonLd()).replace(/</g, "\\u003c") }}
      />
      <SiteNav />
      <main id="top" className="band band-light legal-sec">
        <div className="wrap">
          <header className="founder-hero">
            <div className="founder-portrait">
              <Image
                src={FOUNDER.photo}
                alt={`${FOUNDER.name}, ${FOUNDER.role} of ${FOUNDER.company}`}
                fill
                priority
                sizes="(max-width: 640px) 100vw, 320px"
              />
            </div>
            <div>
              <p className="eyebrow">Founder &amp; CEO</p>
              <h1 className="legal-title">{FOUNDER.name}</h1>
              <p className="legal-intro">
                {FOUNDER.name} is the founder and CEO of {FOUNDER.company}, a software company in Bangladesh. {FOUNDER.name} is a
                full-stack and machine-learning developer who builds every Futels product, from design to deployment.
              </p>
              <ul className="founder-facts">
                <li><span>Role</span>{FOUNDER.role}, {FOUNDER.company}</li>
                <li><span>Education</span>{FOUNDER.education}</li>
                <li><span>Based in</span>Bangladesh</li>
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
            <h2 id="founder-why">Why Futels</h2>
            <p>{FOUNDER.bio}</p>
          </section>

          <section className="legal-body founder-section" aria-labelledby="founder-builds">
            <h2 id="founder-builds">What {FOUNDER.name} builds at Futels</h2>
            <ul className="founder-builds">
              {BUILDS.map((b) => (
                <li key={b.href}>
                  <a href={b.href}>{b.name}</a>
                  <span>{b.note}</span>
                </li>
              ))}
            </ul>
            <p>
              Earlier projects, including a campus app and a live bus tracker, are on the <a href="/work">Work page</a>.
            </p>
          </section>

          <section className="work-cta" aria-labelledby="founder-cta">
            <h2 id="founder-cta">Work with Futels</h2>
            <p>Need a website or an app? Tell us what you need and we&rsquo;ll tell you the cost and how long it takes.</p>
            <a className="pill pill-dark pill-lg" href={PROJECT_INQUIRY_HREF}>Start a project</a>
            <p className="founder-contact">Or write to <a href="mailto:support@futels.tech">support@futels.tech</a>.</p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
