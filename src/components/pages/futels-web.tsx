import type { CSSProperties } from "react";
import Link from "next/link";
import { MarketingMotion } from "@/components/marketing-motion";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { BuildDemo, DEMO_WORDS, DesignDemo, MarketingDemo, RunDemo } from "@/components/web-demos";
import { WebExplorer, type ExplorerGroup } from "@/components/web-explorer";
import { href, translator, type Lang } from "@/lib/i18n";
import { WEB_INQUIRY_HREF } from "@/lib/products";
import { WEB_SERVICE_GROUPS, WEB_STEPS } from "@/lib/web-services";
import "@/app/marketing.css";

const order = (n: number) => ({ "--d": n }) as CSSProperties;

/** Futels Web services, in English (/futels-web) or Bangla (/bn/futels-web). */
export function FutelsWebPage({ lang }: { lang: Lang }) {
  const t = translator(lang);
  const to = (path: string) => href(lang, path);
  const words = DEMO_WORDS[lang];
  const demos: Record<string, React.ReactNode> = {
    build: <BuildDemo w={words} />,
    design: <DesignDemo w={words} />,
    marketing: <MarketingDemo w={words} />,
    run: <RunDemo w={words} />,
  };
  const groups: ExplorerGroup[] = WEB_SERVICE_GROUPS.map((g) => ({
    slug: g.slug,
    title: t(g.title),
    intro: t(g.intro),
    demo: demos[g.slug],
    services: g.services.map((s) => ({ slug: s.slug, name: t(s.name), summary: t(s.summary), includes: s.includes.map((i) => t(i)) })),
  }));
  return (
    <div className="futels-marketing" lang={lang}>
      <MarketingMotion />
      <SiteNav lang={lang} />
      <main id="top" className="band band-light legal-sec fw-page">
        <div className="wrap">
          <header className="work-head" data-reveal>
            <p className="eyebrow">Futels Web</p>
            <h1 className="legal-title">{t("Websites, apps and online marketing")}</h1>
            <p className="legal-intro">
              {t("Everything your business needs online. We design and build websites and apps, bring you customers with SEO and ads, set up online payments and keep it all secure. Tell us what you need, and we’ll tell you the cost and the time.")}
            </p>
          </header>

          <div data-reveal style={order(1)}>
            <WebExplorer
              groups={groups}
              lang={lang}
              quoteHref={to(WEB_INQUIRY_HREF)}
              labels={{
                groups: t("Our services"),
                hint: t("Tap the services you need, then get a quote."),
                add: t("Add"),
                added: t("Added"),
                selected: t("{n} selected"),
                clear: t("Clear"),
                quote: t("Get a quote"),
              }}
            />
          </div>

          <p className="fw-build-note" data-reveal>
            {t("Need bigger custom software, like a business system or your own AI? That’s")} <Link href={to("/#product-developer")}>Futels Developer</Link>
            {t(": tell us what you need and we’ll quote the cost and the time.")}
          </p>

          <section className="fw-how" aria-labelledby="fw-how-title">
            <h2 id="fw-how-title" className="fw-section-title" data-reveal>{t("How it works")}</h2>
            <ol className="fw-steps">
              {WEB_STEPS.map((step, i) => (
                <li key={step.title} data-reveal style={order(i)}>
                  <span className="fw-step-num" aria-hidden="true">{t(String(i + 1))}</span>
                  <h3>{t(step.title)}</h3>
                  <p>{t(step.body)}</p>
                </li>
              ))}
            </ol>
            <p className="work-more" data-reveal>
              {t("One thing we won’t promise: first place on Google. Nobody can honestly promise that. We fix what holds your site back and show you the numbers before and after.")}
            </p>
          </section>

          <section className="work-cta" aria-labelledby="fw-cta-title" data-reveal>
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
