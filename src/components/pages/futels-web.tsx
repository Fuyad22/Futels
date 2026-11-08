import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { href, translator, type Lang } from "@/lib/i18n";
import { WEB_INQUIRY_HREF } from "@/lib/products";
import { WEB_SERVICE_GROUPS, WEB_STEPS } from "@/lib/web-services";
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
            <h1 className="legal-title">{t("Websites, apps and online marketing")}</h1>
            <p className="legal-intro">
              {t("Everything your business needs online. We design and build websites and apps, bring you customers with SEO and ads, set up online payments and keep it all secure. Tell us what you need, and we’ll tell you the cost and the time.")}
            </p>
          </header>

          <nav className="fw-chips" aria-label={t("Our services")}>
            {WEB_SERVICE_GROUPS.flatMap((group) => group.services).map((s) => (
              <a key={s.slug} href={`#${s.slug}`}>{t(s.name)}</a>
            ))}
          </nav>

          {WEB_SERVICE_GROUPS.map((group) => (
            <section key={group.slug} id={group.slug} className="fw-group" aria-labelledby={`fw-${group.slug}-title`}>
              <h2 id={`fw-${group.slug}-title`} className="fw-section-title">{t(group.title)}</h2>
              <p className="fw-group-intro">{t(group.intro)}</p>
              <div className="work-grid fw-services">
                {group.services.map((s) => (
                  <article key={s.slug} id={s.slug} className="work-card">
                    <h3 className="work-name">{t(s.name)}</h3>
                    <p className="work-summary">{t(s.summary)}</p>
                    <ul className="work-highlights">
                      {s.includes.map((item) => <li key={item}>{t(item)}</li>)}
                    </ul>
                  </article>
                ))}
              </div>
            </section>
          ))}

          <p className="fw-build-note">
            {t("Need bigger custom software, like a business system or your own AI? That’s")} <Link href={to("/#product-developer")}>Futels Developer</Link>
            {t(": tell us what you need and we’ll quote the cost and the time.")}
          </p>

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
              {t("One thing we won’t promise: first place on Google. Nobody can honestly promise that. We fix what holds your site back and show you the numbers before and after.")}
            </p>
          </section>

          <section className="work-cta" aria-labelledby="fw-cta-title">
            <h2 id="fw-cta-title">{t("Tell us about your project")}</h2>
            <p>
              {t("Send us a message about what you need. To see what we’ve built, look at")}{" "}
              <Link href={to("/work")}>{t("past work")}</Link>.
            </p>
            <a className="pill pill-dark pill-lg" href={to(WEB_INQUIRY_HREF)}>{t("Get a quote")}</a>
          </section>
        </div>
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}
