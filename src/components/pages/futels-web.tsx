import type { CSSProperties } from "react";
import { GuideLink } from "@/components/guide-link";
import { Link } from "@/components/link";
import { MarketingMotion } from "@/components/marketing-motion";
import { Particles } from "@/components/particles";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { SpeedCheck } from "@/components/speed-check";
import { WebBuilder } from "@/components/web-builder";
import { href, translator, type Lang } from "@/lib/i18n";
import { later } from "@/lib/later";
import { WEB_INQUIRY_HREF } from "@/lib/products";
import { sampleSites } from "@/lib/web-examples";
import { WEB_FAQ, WEB_SERVICE_GROUPS, WEB_STEPS } from "@/lib/web-services";
import "@/app/marketing.css";
import "@/app/marketing-futels-web.css";

const order = (n: number) => ({ "--d": n }) as CSSProperties;
const speedCheckOn = Boolean(process.env.PAGESPEED_API_KEY);

/** Futels Web services, in Bangla (/futels-web) or English (/en/futels-web). */
export function FutelsWebPage({ lang }: { lang: Lang }) {
  const t = translator(lang);
  const to = (path: string) => href(lang, path);
  const quote = to(WEB_INQUIRY_HREF);
  const { sites, words } = sampleSites(lang);
  const groups = WEB_SERVICE_GROUPS.map((g) => ({
    slug: g.slug,
    title: t(g.title),
    intro: t(g.intro),
    services: g.services.map((s) => ({ slug: s.slug, name: t(s.name), summary: t(s.summary), includes: s.includes.map((i) => t(i)) })),
  }));
  return (
    <div className="futels-marketing fwb-page" lang={lang}>
      <MarketingMotion />
      <SiteNav lang={lang} />
      <main id="top" className="band band-light">
        <WebBuilder
          groups={groups}
          sites={sites}
          words={words}
          lang={lang}
          quoteHref={quote}
          labels={{
            title: t("What do you need?"),
            hint: t("Tap what you need and see it on the sample website."),
            yourName: t("Type your business name"),
            kind: t("Kind of business"),
            sample: t("Sample website"),
            picture: t("A sample website on a computer and a phone. It changes as you choose."),
            selected: t("{n} selected"),
            clear: t("Clear"),
            quote: t("Get a quote"),
          }}
          after={
            <div className="fwb-after">
              <p>
                {t("Need bigger custom software, like a business system or your own AI? That’s")} <Link href={to("/futels-developer")}>Futels Developer</Link>
                {t(": tell us what you need and we’ll quote the cost and the time.")}
              </p>
              <GuideLink slug="futels-web" lang={lang} />
            </div>
          }
        >
          <p className="fwb-brand">
            {/* eslint-disable-next-line @next/next/no-img-element -- a small static SVG */}
            <img src="/icons/products/futels-web.svg" alt="" width={40} height={40} />
            <span>Futels <span className="prod-sub">Web</span></span>
            <span className="tool-chip chip-taking-projects">{t("Taking projects")}</span>
          </p>
          <h1>{t("Websites, apps and marketing for your business")}</h1>
          <p className="fwb-intro">{t("We design it, build it, look after it and help people find you. Tell us what you need, and we’ll send you the cost and the time in writing before any work starts.")}</p>
          <div className="fwb-actions">
            <a className="pill pill-dark pill-lg" href={quote} data-quote>{t("Get a quote")}</a>
            <Link className="pill pill-soft pill-lg" href={to("/work")}>{t("See past work")}</Link>
          </div>
        </WebBuilder>

        {/* Google's speed test needs an API key (Google allows no tests without one), so the box
            only appears once PAGESPEED_API_KEY is set in Vercel (and the site rebuilt). */}
        {speedCheckOn && (
          <section className="fwb-speed" aria-labelledby="spd-title" {...later(390, 220)}>
            <div className="wrap fwb-two">
              <div>
                <h2 id="spd-title">{t("How fast is your website?")}</h2>
                <p>{t("Type your website’s address. Google opens it the way a real phone would and times it. Free, and it takes about a minute.")}</p>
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
            </div>
          </section>
        )}

        <section className="fwb-how" aria-labelledby="fwb-how-title" {...later(790, 480)}>
          <div className="wrap">
            <h2 id="fwb-how-title">{t("How it works")}</h2>
            <ol>
              {WEB_STEPS.map((step, i) => (
                <li key={step.title} data-reveal style={order(i)}>
                  <span aria-hidden="true">{t(String(i + 1))}</span>
                  <h3>{t(step.title)}</h3>
                  <p>{t(step.body)}</p>
                </li>
              ))}
            </ol>
            <div className="fwb-promise">
              <p>{t("One thing we won’t promise: first place on Google.")}</p>
              <p>{t("Nobody can honestly promise that. We fix what holds your site back and show you the numbers before and after.")}</p>
            </div>
          </div>
        </section>

        <section className="fwb-faq" aria-labelledby="fwb-faq-title" {...later(410, 300)}>
          <div className="wrap fwb-two">
            <h2 id="fwb-faq-title">{t("Questions people ask")}</h2>
            <div className="fwb-answers">
              {WEB_FAQ.map((item) => (
                <details key={item.q}>
                  <summary>
                    {t(item.q)}
                    <span aria-hidden="true">
                      <svg viewBox="0 0 20 20" fill="none" width="16" height="16"><path d="M5 7.5l5 5 5-5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </span>
                  </summary>
                  <p>{t(item.a)}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <section id="contact" className="band band-dark fwb-contact" aria-labelledby="fwb-cta-title" {...later(200, 200)}>
        <Particles tone="dark" />
        <div className="wrap-narrow" data-reveal>
          <h2 id="fwb-cta-title">{t("Tell us about your project")}</h2>
          <p>
            {t("Send us a message about what you need. To see what we’ve built, look at")}{" "}
            <Link href={to("/work")}>{t("past work")}</Link>{lang === "bn" ? "।" : "."}
          </p>
          <a className="pill pill-dark pill-lg" href={quote} data-quote data-magnetic>{t("Get a quote")}</a>
        </div>
      </section>
      <SiteFooter lang={lang} product="Web" icon="futels-web" />
    </div>
  );
}
