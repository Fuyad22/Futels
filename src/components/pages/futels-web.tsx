import type { CSSProperties } from "react";
import Link from "next/link";
import { MarketingMotion } from "@/components/marketing-motion";
import { ProductHero } from "@/components/product-hero";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { SpeedCheck } from "@/components/speed-check";
import { BuildDemo, DEMO_WORDS, DesignDemo, MarketingDemo, RunDemo } from "@/components/web-demos";
import { WebExplorer, type ExplorerGroup } from "@/components/web-explorer";
import { href, translator, type Lang } from "@/lib/i18n";
import { WEB_INQUIRY_HREF } from "@/lib/products";
import { WEB_FAQ, WEB_SERVICE_GROUPS, WEB_STEPS } from "@/lib/web-services";
import "@/app/marketing.css";
import "@/app/marketing-futels-web.css";

const order = (n: number) => ({ "--d": n }) as CSSProperties;
const speedCheckOn = Boolean(process.env.PAGESPEED_API_KEY);

/** Futels Web services, in Bangla (/futels-web) or English (/en/futels-web). */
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
          <ProductHero
            guide={{ slug: "futels-web", lang }}
            icon="futels-web" name="Futels Web" color="#d9431e"
            chip={t("Taking projects")} chipClass="chip-taking-projects"
            title={t("Websites, apps and online marketing")}
            intro={t("Everything your business needs online. We design and build websites and apps, bring you customers with SEO and ads, set up online payments and keep it all secure. Tell us what you need, and we’ll tell you the cost and the time.")}
          >
            <a className="pill pill-dark pill-lg" href={to(WEB_INQUIRY_HREF)}>{t("Get a quote")}</a>
            <Link className="pill pill-soft pill-lg" href={to("/work")}>{t("See past work")}</Link>
          </ProductHero>

          {/* Google's speed test needs an API key (Google allows no tests without one), so the box
              only appears once PAGESPEED_API_KEY is set in Vercel (and the site rebuilt). */}
          {speedCheckOn && (
          <section className="spd-section" aria-labelledby="spd-title" data-reveal style={order(1)}>
            <div className="spd-head">
              <h2 id="spd-title" className="fw-section-title">{t("How fast is your website?")}</h2>
              <p className="fw-group-intro">{t("Type your website’s address. Google opens it the way a real phone would and times it. Free, and it takes about a minute.")}</p>
            </div>
            <SpeedCheck
              lang={lang}
              labels={{
                label: t("Website address"),
                placeholder: "yourshop.com",
                device: t("Test as"),
                phone: t("Phone"),
                computer: t("Computer"),
                check: t("Check speed"),
                checking: t("Checking…"),
                checkingNote: t("This takes up to a minute: Google is opening your site right now."),
                resultFor: t("Result for"),
                score: t("Speed score"),
                onPhone: t("on a phone"),
                onComputer: t("on a computer"),
                checkedAt: t("Checked"),
                verdict: {
                  good: t("Fast. Visitors won’t be kept waiting."),
                  ok: t("Not bad, but it could be faster."),
                  poor: t("Slow. Many visitors leave before a slow page opens."),
                },
                ratings: { good: t("Good"), ok: t("Needs work"), poor: t("Slow") },
                metrics: {
                  fcp: { name: t("First thing appears"), about: t("When the first text or picture shows up.") },
                  lcp: { name: t("Main content appears"), about: t("When the biggest part of the page, usually the main picture or heading, is visible.") },
                  si: { name: t("Page fills in"), about: t("How quickly the whole page fills in.") },
                  tbt: { name: t("Ready to use"), about: t("How long the page is too busy to respond when someone taps.") },
                  cls: { name: t("Stays still"), about: t("How much text and pictures jump around while it loads. Lower is better.") },
                },
                tipsTitle: t("What would make it faster"),
                tips: {
                  "render-blocking-resources": t("Load styles and scripts without holding up the page"),
                  "uses-optimized-images": t("Compress the images"),
                  "modern-image-formats": t("Use modern image formats (WebP, AVIF)"),
                  "uses-responsive-images": t("Send phones smaller images"),
                  "offscreen-images": t("Load pictures further down only when they’re needed"),
                  "unused-javascript": t("Remove code the page doesn’t use"),
                  "unused-css-rules": t("Remove styles the page doesn’t use"),
                  "unminified-javascript": t("Shrink the JavaScript files"),
                  "unminified-css": t("Shrink the CSS files"),
                  "server-response-time": t("Make the server answer faster"),
                  "uses-text-compression": t("Turn on compression on the server"),
                  "redirects": t("Avoid extra redirects"),
                  "efficient-animated-content": t("Use video instead of big GIFs"),
                  "uses-long-cache-ttl": t("Let browsers keep files for longer (caching)"),
                  "total-byte-weight": t("Make the whole page lighter"),
                  "dom-size": t("Simplify the page’s structure"),
                  "font-display": t("Show text while the fonts are still loading"),
                  "third-party-summary": t("Cut down outside scripts (chat widgets, trackers)")
                },
                saves: t("could save about {s}"),
                noTips: t("Nothing big to fix. Nice work."),
                field: t("Real visitors (Chrome, last 28 days): the main content appears in {s}"),
                source: t("Measured by Google PageSpeed Insights."),
                seconds: t("s"),
                ms: t("ms"),
                fixTitle: t("Want it faster?"),
                fixBody: t("We fix what slows your site down and show you the speed before and after."),
                fixCta: t("Make my site faster"),
                fixHref: to("/contact?topic=web&services=speed"),
              }}
            />
          </section>
          )}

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
            {t("Need bigger custom software, like a business system or your own AI? That’s")} <Link href={to("/futels-developer")}>Futels Developer</Link>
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

          <section className="fw-faq" aria-labelledby="fw-faq-title" data-reveal>
            <h2 id="fw-faq-title" className="fw-section-title">{t("Questions people ask")}</h2>
            <div>
              {WEB_FAQ.map((item) => (
                <details key={item.q}>
                  <summary>{t(item.q)}</summary>
                  <p>{t(item.a)}</p>
                </details>
              ))}
            </div>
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
      <SiteFooter lang={lang} product="Web" icon="futels-web" />
    </div>
  );
}
