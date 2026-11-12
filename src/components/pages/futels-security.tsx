import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { SecurityCheck, type SecurityCheckLabels } from "@/components/security-check";
import { href, translator, type Lang } from "@/lib/i18n";
import "@/app/marketing.css";

const WHAT_WE_CHECK = [
  { title: "Connection", text: "HTTPS, the certificate and its expiry date, and whether http:// sends people to https://." },
  { title: "Browser protection", text: "The security headers that stop injected scripts, clickjacking and file-type tricks." },
  { title: "Cookies", text: "Whether cookies are limited to HTTPS and kept away from other sites." },
  { title: "Email protection", text: "SPF and DMARC, which stop people sending fake email in your name." },
];

const SERVICE = [
  "Fix everything this check finds: HTTPS, security headers, cookies and email records",
  "Look for the common holes in sign-in, forms and admin pages (the OWASP Top 10)",
  "Update old plugins, themes and packages that have known holes",
  "Turn on two-step login and backups for your team’s email and accounts",
  "A short report in plain words: what we found, what we fixed, what’s left",
];

/** Futels Security: a free website check, and the paid "we fix it" service. */
export function FutelsSecurityPage({ lang }: { lang: Lang }) {
  const t = translator(lang);
  const to = (path: string) => href(lang, path);
  const fixHref = to("/contact?topic=security");
  const labels: SecurityCheckLabels = {
    label: t("Website address"),
    placeholder: t("yourshop.com"),
    check: t("Check my website"),
    checking: t("Checking…"),
    checkingNote: t("Checking HTTPS, headers, cookies and email records. This takes up to 15 seconds."),
    resultFor: t("Security check for"),
    checkedAt: t("checked"),
    score: t("Score"),
    groups: { connection: t("Connection"), headers: t("Browser protection"), cookies: t("Cookies"), email: t("Email protection") },
    statuses: { pass: t("Good"), warn: t("Needs work"), fail: t("Problem"), info: t("Note") },
    howToFix: t("How to fix:"),
    summaryGood: t("Well set up. Nothing important to fix from the outside."),
    summaryWork: t("{count} things to fix. None of them is hard, and each one closes a real gap."),
    summaryBad: t("There’s a serious problem that visitors can see. Fix the red items first."),
    fixTitle: t("Want us to fix these for you?"),
    fixBody: t("Send us the address. We’ll fix what this check found and tell you the cost first."),
    fixCta: t("Ask for a security check"),
    fixHref,
    again: t("Check another site"),
  };

  return (
    <div className="futels-marketing" lang={lang}>
      <SiteNav lang={lang} />
      <main id="top" className="band band-light legal-sec">
        <div className="wrap">
          <header className="work-head sec-head">
            <p className="eyebrow">Futels Security</p>
            <h1 className="legal-title">{t("Is your website safe?")}</h1>
            <p className="legal-intro">
              {t("Type your website’s address. In about ten seconds we check its HTTPS, security settings, cookies and email protection, and tell you what to fix in plain words. Free, no sign-up.")}
            </p>
          </header>

          <SecurityCheck lang={lang} labels={labels} />

          <p className="sec-honest">
            {t("This is a quick check from the outside: it only looks at what any visitor’s browser can see. It doesn’t try passwords, test your forms or touch your server, so it isn’t a full security audit.")}
          </p>

          <section aria-labelledby="sec-what-title">
            <h2 id="sec-what-title" className="fw-section-title">{t("What the free check looks at")}</h2>
            <div className="work-grid sec-what">
              {WHAT_WE_CHECK.map((item) => (
                <article key={item.title} className="work-card">
                  <h3 className="work-name">{t(item.title)}</h3>
                  <p className="work-summary">{t(item.text)}</p>
                </article>
              ))}
            </div>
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
        </div>
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}
