import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { href, translator, type Lang } from "@/lib/i18n";
import { WEB_INQUIRY_HREF } from "@/lib/products";
import { WEB_SERVICES, WEB_STEPS } from "@/lib/web-services";
import "@/app/marketing.css";

/** Futels Web services, in English (/futels-web) or Bangla (/bn/futels-web). */
export function FutelsWebPage({ lang }: { lang: Lang }) {
  const t = translator(lang);
  const to = (path: string) => href(lang, path);
  return (
    <div className="futels-marketing" lang={lang}>
      <SiteNav lang={lang} />
      <main id="top" className="band band-light legal-sec">
        <div className="wrap">
          <header className="work-head">
            <p className="eyebrow">Futels Web</p>
            <h1 className="legal-title">{t("Websites that work on every screen, load fast and get found.")}</h1>
            <p className="legal-intro">
              {t("Services for the website you already have. Send us the link and tell us what isn’t working: we’ll tell you what we’d change, what it costs and how long it takes.")}
            </p>
          </header>

          <section aria-labelledby="fw-services-title">
            <h2 id="fw-services-title" className="fw-section-title">{t("What we do")}</h2>
            <div className="work-grid fw-services">
              {WEB_SERVICES.map((s) => (
                <article key={s.slug} id={s.slug} className="work-card">
                  <h3 className="work-name">{t(s.name)}</h3>
                  <p className="work-summary">{t(s.summary)}</p>
                  <ul className="work-highlights">
                    {s.includes.map((item) => <li key={item}>{t(item)}</li>)}
                  </ul>
                </article>
              ))}
            </div>
            <p className="fw-build-note">
              {t("Need a new website or app built? That’s")} <Link href={to("/#product-developer")}>Futels Developer</Link>
              {t(": tell us what you need and we’ll quote the cost and the time.")}
            </p>
          </section>

          <section className="fw-how" aria-labelledby="fw-how-title">
            <h2 id="fw-how-title" className="fw-section-title">{t("How it works")}</h2>
            <ol className="fw-steps">
              {WEB_STEPS.map((step, i) => (
                <li key={step.title}>
                  <span className="fw-step-num" aria-hidden="true">{t(String(i + 1))}</span>
                  <h3>{t(step.title)}</h3>
                  <p>{t(step.body)}</p>
                </li>
              ))}
            </ol>
            <p className="work-more">
              {t("One promise we won’t make: first place on Google. No one can promise that honestly. We fix what holds a site back and show you the numbers before and after.")}
            </p>
          </section>

          <section className="work-cta" aria-labelledby="fw-cta-title">
            <h2 id="fw-cta-title">{t("Want your website looked at?")}</h2>
            <p>
              {t("Email us the link and what you’d like to improve. To see what we’ve built, look at")}{" "}
              <Link href={to("/work")}>{t("past work")}</Link>.
            </p>
            <a className="pill pill-dark pill-lg" href={to(WEB_INQUIRY_HREF)}>{t("Ask about your website")}</a>
          </section>
        </div>
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}
