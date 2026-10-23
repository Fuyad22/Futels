import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { WEB_INQUIRY_HREF } from "@/lib/products";
import { pageMetadata } from "@/lib/seo";
import { WEB_SERVICES, WEB_STEPS } from "@/lib/web-services";
import "../marketing.css";

export const metadata = pageMetadata({
  path: "/futels-web",
  title: "Futels Web",
  description:
    "Website services from Futels for the site you already have: responsive design, faster loading, SEO and visitor analytics.",
});

export default function FutelsWebPage() {
  return (
    <div className="futels-marketing">
      <SiteNav />
      <main id="top" className="band band-light legal-sec">
        <div className="wrap">
          <header className="work-head">
            <p className="eyebrow">Futels Web</p>
            <h1 className="legal-title">Websites that work on every screen, load fast and get found.</h1>
            <p className="legal-intro">
              Services for the website you already have. Send us the link and tell us what isn&rsquo;t working:
              we&rsquo;ll tell you what we&rsquo;d change, what it costs and how long it takes.
            </p>
          </header>

          <section aria-labelledby="fw-services-title">
            <h2 id="fw-services-title" className="fw-section-title">What we do</h2>
            <div className="work-grid fw-services">
              {WEB_SERVICES.map((s) => (
                <article key={s.slug} id={s.slug} className="work-card">
                  <h3 className="work-name">{s.name}</h3>
                  <p className="work-summary">{s.summary}</p>
                  <ul className="work-highlights">
                    {s.includes.map((item) => <li key={item}>{item}</li>)}
                  </ul>
                </article>
              ))}
            </div>
            <p className="fw-build-note">
              Need a new website or app built? That&rsquo;s{" "}
              <Link href="/#product-developer">Futels Developer</Link>: tell us what you need and we&rsquo;ll quote
              the cost and the time.
            </p>
          </section>

          <section className="fw-how" aria-labelledby="fw-how-title">
            <h2 id="fw-how-title" className="fw-section-title">How it works</h2>
            <ol className="fw-steps">
              {WEB_STEPS.map((step, i) => (
                <li key={step.title}>
                  <span className="fw-step-num" aria-hidden="true">{i + 1}</span>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                </li>
              ))}
            </ol>
            <p className="work-more">
              One promise we won&rsquo;t make: first place on Google. No one can promise that honestly. We fix what
              holds a site back and show you the numbers before and after.
            </p>
          </section>

          <section className="work-cta" aria-labelledby="fw-cta-title">
            <h2 id="fw-cta-title">Want your website looked at?</h2>
            <p>
              Email us the link and what you&rsquo;d like to improve. To see what we&rsquo;ve built, look at{" "}
              <Link href="/work">past work</Link>.
            </p>
            <a className="pill pill-dark pill-lg" href={WEB_INQUIRY_HREF}>Ask about your website</a>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
