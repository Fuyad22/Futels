import { GuideLink } from "@/components/guide-link";
import { MarketingMotion } from "@/components/marketing-motion";
import { Particles } from "@/components/particles";
import { PrivateAddress } from "@/components/private-address";
import { ShopFront } from "@/components/shop-front";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { href, translator, type Lang } from "@/lib/i18n";
import { later } from "@/lib/later";
import { FAQ, joined, LOCKS, SAMPLE_CHECKS, SAMPLE_HOST, SERVICE, type Text } from "@/lib/security-page";
import { SECURITY_PLANS, planAction } from "@/lib/security-plans";
import { banglaNumbers, checkText } from "@/lib/security-scan";
import { CHECK_EVERY } from "@/lib/site-watch";
import { siteWatchEmail } from "@/lib/site-watch-email";
import { taka } from "@/lib/store";
import "@/app/marketing.css";
import "@/app/marketing-futels-security.css";

const MONTH = Array.from({ length: 30 }, (_, day) => day);

/** Futels Security: the free website check, the monthly plans and the paid "we fix it" service (/futels-security, /en/futels-security). */
export function FutelsSecurityPage({ lang }: { lang: Lang }) {
  const bn = lang === "bn";
  const t = translator(lang);
  const x = (text: Text) => joined(text[lang]);
  const to = (path: string) => href(lang, path);
  const n = (value: number) => value.toLocaleString(bn ? "bn-BD" : "en-GB");
  const sample = SAMPLE_CHECKS.map((c) => ({ id: c.id, group: c.group, status: c.status, ...checkText(bn ? banglaNumbers(c) : c, t) }));
  // The same function writes the real alerts, so the sample can't promise a different email.
  const certificate = SAMPLE_CHECKS.find((c) => c.id === "certificate")!;
  const email = siteWatchEmail(SAMPLE_HOST, lang, { certificate, worse: [] }, new Date("2026-12-20T02:31:00Z"));
  const [emailIntro, emailItem, , emailHelp] = email.text.split("\n\n");
  return (
    <div className="futels-marketing sfs-page" lang={lang}>
      <PrivateAddress name="url" />
      <MarketingMotion />
      <SiteNav lang={lang} />
      <main id="top" className="band band-light">
        <ShopFront lang={lang} sample={sample} />

        <section id="plans" className="sfs-plans" aria-labelledby="sfs-plans-title" {...later(1600, 1030)}>
          <div className="wrap">
            <div className="sfs-head">
              <h2 id="sfs-plans-title">{bn ? "একবারের চেক মানে একদিনের\u00a0খবর" : "One check shows one\u00a0day"}</h2>
              <p>
                {bn
                  ? "মাসিক প্ল্যানে আমরা বারবার চেক করি, আর কিছু খারাপ হলে আপনাকে ইমেইল করি। এটা এখন শুরুর ধাপে: আপনি জানান, আমরা চালু করে দেবো।"
                  : "With a monthly plan we keep checking, and email you when something gets worse. It’s early access: tell us you want it and we’ll set it up for you."}
              </p>
            </div>
            {SECURITY_PLANS.map((plan) => {
              const go = planAction(plan);
              const checks = MONTH.filter((day) => day % CHECK_EVERY[plan.id] === 0).length;
              return (
                <article key={plan.id} className="sfs-plan">
                  <h3>{x(plan.name)}</h3>
                  <p className="sfs-price">{taka(plan.priceBdt, bn)} <span>{bn ? "প্রতি মাসে" : "a month"}</span></p>
                  <div className="sfs-month">
                    <div aria-hidden="true">{MONTH.map((day) => <i key={day} data-check={day % CHECK_EVERY[plan.id] === 0 || undefined} />)}</div>
                    <p>
                      <b>{bn ? `৩০ দিনে ${n(checks)}টা চেক` : `${n(checks)} checks in 30 days`}</b>
                      <span>{bn ? `${n(plan.sites)}টা ওয়েবসাইট` : `${n(plan.sites)} ${plan.sites === 1 ? "website" : "websites"}`}</span>
                    </p>
                  </div>
                  <ul>{plan.points.map((point) => <li key={point.en}>{x(point)}</li>)}</ul>
                  <a className="pill pill-dark" href={to(go.href)}>{x(go.label)}<span className="sfs-hidden">{`: ${x(plan.name)}`}</span></a>
                </article>
              );
            })}
            <div className="sfs-mail">
              <div>
                <h3>{bn ? "ইমেইলটা দেখতে এরকম" : "What the email looks like"}</h3>
                <p>{bn ? "কী বদলেছে, তাতে কী হতে পারে আর কীভাবে ঠিক করবেন, সব একসাথে।" : "What changed, what it can lead to and how to fix it, all in one place."} {t("Cancel any time. No contract.")}</p>
              </div>
              <blockquote>
                <p className="sfs-from"><b>Futels Security</b><span>{bn ? "নমুনা" : "Sample"}</span></p>
                <p className="sfs-subject">{email.subject}</p>
                <p>{emailIntro}</p>
                <p className="sfs-item">{emailItem.replace(/^- /, "")}</p>
                <p>{emailHelp}</p>
              </blockquote>
            </div>
          </div>
        </section>

        <section className="sfs-faq" aria-labelledby="sfs-faq-title" {...later(590, 450)}>
          <div className="wrap sfs-two">
            <div>
              <h2 id="sfs-faq-title">{bn ? "যা জানতে চাইতে পারেন" : "Questions you may have"}</h2>
              <GuideLink slug="futels-security" lang={lang} />
            </div>
            <div className="sfs-answers">
              <details>
                <Question>{bn ? "পাঁচটা তালা কীসের?" : "What do the five locks stand for?"}</Question>
                <dl>{LOCKS.map((lock) => <div key={lock.group}><dt>{x(lock.name)}</dt><dd>{x(lock.stands)}</dd></div>)}</dl>
              </details>
              {FAQ.map((item) => (
                <details key={item.q.en}>
                  <Question>{x(item.q)}</Question>
                  <p>{x(item.a)}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <section id="service" className="band band-dark sfs-service" aria-labelledby="sfs-service-title" {...later(850, 350)}>
        <Particles tone="dark" />
        <div className="wrap sfs-two">
          <div>
            <h2 id="sfs-service-title"><span>{bn ? "ফাঁক খুঁজে বের করি," : "We find the holes"}</span> <span>{bn ? "তারপর ঠিক করি" : "and fix them"}</span></h2>
            <p>{t("We only test websites and systems you own, or that you have written permission to have tested.")}</p>
            <a className="pill pill-dark pill-lg" href={to("/contact?topic=security")} data-magnetic>{t("Ask for a security check")}</a>
          </div>
          <div>
            <p>{t("The free check is a start. When we do a security check for your business, we:")}</p>
            <ul>{SERVICE.map((item) => <li key={item.en}>{x(item)}</li>)}</ul>
          </div>
        </div>
      </section>
      <SiteFooter lang={lang} product="Security" icon="futels-security" instagram="security" />
    </div>
  );
}

function Question({ children }: { children: string }) {
  return (
    <summary>
      {children}
      <span aria-hidden="true">
        <svg viewBox="0 0 20 20" fill="none" width="16" height="16"><path d="M5 7.5l5 5 5-5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </span>
    </summary>
  );
}
