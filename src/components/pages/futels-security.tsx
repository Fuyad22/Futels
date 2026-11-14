import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { SecurityCheck, type SecurityCheckLabels } from "@/components/security-check";
import { href, translator, type Lang } from "@/lib/i18n";
import { SECURITY_PLANS, planAction } from "@/lib/security-plans";
import { taka } from "@/lib/store";
import "@/app/marketing.css";

const EXAMPLES = ["futels.com", "google.com", "github.com"];

const HOW = [
  { title: "Type your address", text: "Your shop, school or company website. Nothing to install, no account." },
  { title: "We look from the outside", text: "The same things a visitor’s browser sees: the connection, settings, page and email records." },
  { title: "Fix what matters", text: "Each problem comes with what it means and how to fix it, most urgent first." },
];

// Icons are simple strokes on a 24×24 grid.
const WHAT_WE_CHECK = [
  { title: "Connection", text: "HTTPS, the certificate and its expiry, the TLS version, and whether http:// sends people to https://.", icon: "M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5zM12 15v2" },
  { title: "Browser protection", text: "The security headers that stop injected scripts, clickjacking, file-type tricks and camera or location requests.", icon: "M12 3 4 6v6c0 5 3.5 8.5 8 10 4.5-1.5 8-5 8-10V6l-8-3Z" },
  { title: "Page content", text: "Insecure http:// files and forms, code loaded from other websites, and a contact for reporting holes.", icon: "M4 5h16v14H4zM4 9h16M8 13h5M8 16h8" },
  { title: "Cookies", text: "Whether cookies are limited to HTTPS and kept away from other sites.", icon: "M12 3a9 9 0 1 0 9 9 3 3 0 0 1-3-3 3 3 0 0 1-3-3 3 3 0 0 1-3-3ZM9 13h.01M14 16h.01M10 17.5h.01" },
  { title: "Email protection", text: "SPF and DMARC, which stop people sending fake email in your name.", icon: "M3 6h18v12H3zM3 7l9 6 9-6" },
];

const SERVICE = [
  "Fix everything this check finds: HTTPS, security headers, cookies and email records",
  "Look for the common holes in sign-in, forms and admin pages (the OWASP Top 10)",
  "Update old plugins, themes and packages that have known holes",
  "Turn on two-step login and backups for your team’s email and accounts",
  "A short report in plain words: what we found, what we fixed, what’s left",
];

const FAQ = [
  {
    q: "Is it safe to check a website?",
    a: "Yes. The check only reads what any browser sees when it opens the site. It doesn’t log in, fill in forms or try any attack, so it can’t harm the site.",
  },
  {
    q: "Do you keep the results?",
    a: "No. We don’t save which sites you check. A result is kept for five minutes only, so checking the same site again is quick. Your recent checks are remembered in your own browser.",
  },
  {
    q: "My site got a low grade. Is it hacked?",
    a: "Not necessarily. The grade shows how well the site is protected, not whether it has been attacked. Most problems take minutes to fix.",
  },
  {
    q: "What does a full security check cost?",
    a: "It depends on the site. Send us the address and what it does, and we’ll tell you the cost before we start.",
  },
];

/** Futels Security: a free website check, and the paid "we fix it" service. */
export function FutelsSecurityPage({ lang }: { lang: Lang }) {
  const t = translator(lang);
  const bn = lang === "bn";
  const to =(path: string) => href(lang, path);
  const fixHref = to("/contact?topic=security");
  const labels: SecurityCheckLabels = {
    label: t("Website address"),
    placeholder: t("yourshop.com"),
    check: t("Check my website"),
    checking: t("Checking…"),
    tryLabel: t("Try:"),
    recentLabel: t("Your recent checks:"),
    steps: [t("Finding the website"), t("Checking the connection and certificate"), t("Reading the security settings"), t("Looking at the page and cookies"), t("Checking email protection")],
    resultFor: t("Security check for"),
    checkedAt: t("checked"),
    score: t("Score"),
    groups: { connection: t("Connection"), headers: t("Browser protection"), content: t("Page content"), cookies: t("Cookies"), email: t("Email protection") },
    statuses: { pass: t("Good"), warn: t("Needs work"), fail: t("Problem"), info: t("Note") },
    counts: { fail: t("problems"), warn: t("to improve"), pass: t("good"), info: t("notes") },
    filters: { all: t("All"), fix: t("To fix"), good: t("Good"), notes: t("Notes") },
    howToFix: t("How to fix:"),
    summaryGood: t("Well set up. Nothing important to fix from the outside."),
    summaryWork: t("{count} things to fix. None of them is hard, and each one closes a real gap."),
    summaryBad: t("There’s a serious problem that visitors can see. Fix the red items first."),
    fixTitle: t("Want us to fix these for you?"),
    fixBody: t("Send us the address. We’ll fix what this check found and tell you the cost first."),
    fixCta: t("Ask for a security check"),
    fixHref,
    again: t("Check another site"),
    copy: t("Copy report"),
    copied: t("Report copied"),
    share: t("Share link"),
    shared: t("Link copied"),
    nothingHere: t("Nothing in this list."),
  };

  return (
    <div className="futels-marketing" lang={lang} data-product="security">
      <SiteNav lang={lang} />
      <main id="top" className="band band-light legal-sec sec-page">
        <div className="wrap">
          <header className="sec-hero">
            <div className="sec-hero-text">
              <p className="eyebrow eyebrow-product">
              {/* eslint-disable-next-line @next/next/no-img-element -- a small static SVG */}
              <img src="/icons/products/futels-security.svg" alt="" width={40} height={40} />
              Futels Security
            </p>
              <h1 className="legal-title">{t("Is your website safe?")}</h1>
              <p className="legal-intro">
                {t("Type your website’s address. In about ten seconds we check its HTTPS, security settings, page, cookies and email protection, and tell you what to fix in plain words. Free, no sign-up.")}
              </p>
            </div>
            <div className="sec-hero-art" aria-hidden="true">
              <div className="sec-orbit sec-orbit-1" />
              <div className="sec-orbit sec-orbit-2" />
              <svg className="sec-hero-shield" viewBox="0 0 120 136">
                <defs>
                  <linearGradient id="sec-shield-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#ffffff" />
                    <stop offset="1" stopColor="#efece6" />
                  </linearGradient>
                </defs>
                <path d="M60 6 12 24v34c0 32 20 56 48 70 28-14 48-38 48-70V24L60 6Z" fill="url(#sec-shield-fill)" stroke="#121212" strokeWidth="3" />
                <path className="sec-hero-tick" d="M40 70l14 14 28-30" fill="none" stroke="#2f7d5b" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="sec-dot sec-dot-1" />
              <span className="sec-dot sec-dot-2" />
              <span className="sec-dot sec-dot-3" />
            </div>
          </header>

          <SecurityCheck lang={lang} labels={labels} examples={EXAMPLES} />

          <p className="sec-honest">
            {t("This is a quick check from the outside: it only looks at what any visitor’s browser can see. It doesn’t try passwords, test your forms or touch your server, so it isn’t a full security audit.")}
          </p>

          <section className="sec-how" aria-labelledby="sec-how-title">
            <h2 id="sec-how-title" className="fw-section-title">{t("How it works")}</h2>
            <ol>
              {HOW.map((step, i) => (
                <li key={step.title}>
                  <span className="sec-how-num" aria-hidden="true">{t(String(i + 1))}</span>
                  <h3>{t(step.title)}</h3>
                  <p>{t(step.text)}</p>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="sec-what-title">
            <h2 id="sec-what-title" className="fw-section-title">{t("What the free check looks at")}</h2>
            <div className="sec-what">
              {WHAT_WE_CHECK.map((item) => (
                <article key={item.title} className="sec-what-card">
                  <span className="sec-what-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24"><path d={item.icon} /></svg>
                  </span>
                  <h3>{t(item.title)}</h3>
                  <p>{t(item.text)}</p>
                </article>
              ))}
            </div>
          </section>

          <section aria-labelledby="sec-plans-title">
            <h2 id="sec-plans-title" className="fw-section-title">{t("Keep watching your website")}</h2>
            <p className="sec-honest sec-plans-intro">
              {t("A check shows one day. A monthly plan checks again and again, and emails you when something changes. Early access: tell us you want it and we’ll set it up for you.")}
            </p>
            <div className="work-grid sec-plans">
              {SECURITY_PLANS.map((plan) => {
                const action = planAction(plan);
                return (
                  <article key={plan.id} className="work-card sec-plan">
                    <h3 className="work-name">{bn ? plan.name.bn : plan.name.en}</h3>
                    <p className="work-summary">
                      <strong>{taka(plan.priceBdt, bn)}</strong>
                      {bn ? " প্রতি মাসে" : " per month"} · {bn ? `${plan.sites.toLocaleString("bn-BD")}টা ওয়েবসাইট` : `${plan.sites} ${plan.sites === 1 ? "website" : "websites"}`}
                    </p>
                    <ul className="work-highlights">
                      {plan.points.map((p) => <li key={p.en}>{bn ? p.bn : p.en}</li>)}
                    </ul>
                    <a className="pill pill-dark" href={to(action.href)}>{bn ? action.label.bn : action.label.en}</a>
                  </article>
                );
              })}
            </div>
            <p className="sec-plans-note">{t("Cancel any time. No contract.")}</p>
          </section>

          <section className="work-cta" aria-labelledby="sec-service-title">
            <h2 id="sec-service-title">{t("We find the holes and fix them")}</h2>
            <p>{t("The free check is a start. When we do a security check for your business, we:")}</p>
            <ul className="work-highlights sec-service">
              {SERVICE.map((item) => <li key={item}>{t(item)}</li>)}
            </ul>
            <p className="sec-permission">{t("We only test websites and systems you own, or that you have written permission to have tested.")}</p>
            <a className="pill pill-dark pill-lg" href={fixHref}>{t("Ask for a security check")}</a>
          </section>

          <section className="sec-faq" aria-labelledby="sec-faq-title">
            <h2 id="sec-faq-title" className="fw-section-title">{t("Questions")}</h2>
            {FAQ.map((item) => (
              <details key={item.q}>
                <summary>{t(item.q)}</summary>
                <p>{t(item.a)}</p>
              </details>
            ))}
          </section>
        </div>
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}
