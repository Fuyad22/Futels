import type { CSSProperties } from "react";
import Link from "next/link";
import { FacebookIcon, InstagramIcon, LinkedinIcon } from "@/components/icons";
import { LogoMark } from "@/components/logo";
import { href, translator, type Lang } from "@/lib/i18n";
import { PRODUCT_LINES } from "@/lib/products";
import { PRODUCT_INSTAGRAM, SOCIAL_LINKS, type ProductInstagram } from "@/lib/social";
import { storeSiteLink } from "@/lib/store-host";

const SOCIAL_ICONS = { instagram: InstagramIcon, facebook: FacebookIcon, linkedin: LinkedinIcon };

type FooterLink = { href: string; label: string };

// Pages of this app open with next/link (prefetched, no full reload); the other Futels apps
// (Education, AI, Agriculture) and mailto links need a plain <a>.
const isAppPage = (href: string) => href.startsWith("/") && !/^\/futels-(education|ai|agriculture)/.test(href);

const COLUMNS: { title: string; links: FooterLink[] }[] = [
  {
    title: "Products",
    links: PRODUCT_LINES.map((product) => ({ href: product.href, label: product.name })),
  },
  {
    title: "Company",
    links: [
      { href: "/store", label: "Store" },
      { href: "/work", label: "Work" },
      { href: "/futels-web", label: "Website services" },
      { href: "/finance", label: "Finance planning" },
      { href: "/#approach", label: "Approach" },
      { href: "/founder", label: "Founder" },
      { href: "/news", label: "News" },
      { href: "/#faq", label: "FAQ" },
      { href: "/docs", label: "Help guides" },
      { href: "/developers", label: "Developers" },
      { href: "/contact", label: "Contact" },
    ],
  },
  {
    title: "Trust",
    links: [
      { href: "/trust", label: "Trust & security" },
      { href: "/privacy", label: "Privacy policy" },
      { href: "/terms", label: "Terms of service" },
      { href: "/refund", label: "Refund policy" },
      { href: "/trust#disclosure", label: "Report a vulnerability" },
    ],
  },
  {
    title: "Account",
    links: [
      { href: "/login", label: "Log in" },
      { href: "/signup", label: "Create account" },
    ],
  },
];

/** Site-wide footer for the marketing, legal and trust pages, in English or Bangla. */
/** `origin`: set on the store's own address, so links to the rest of the site point back to the main site. */
/**
 * The footer of every public page. The logo at the bottom is giant on the home page (`big`); on other pages it is
 * small, with the same animation, and names the page's product when there is one (`product="Web"` shows "Futels Web").
 * `icon` (a product icon name) puts that product's symbol, without its tile (/icons/products/<icon>-mark.svg), in place of the Futels mark.
 * `instagram`: a product with its own Instagram account (lib/social.ts); the Instagram link goes there instead.
 */
export function SiteFooter({ lang = "en", origin, big = false, product, icon, instagram }: {
  lang?: Lang; origin?: string; big?: boolean; product?: string; icon?: string; instagram?: ProductInstagram;
}) {
  const letters: { letter: string; sub: boolean }[] = [
    ..."Futels".split("").map((letter) => ({ letter, sub: false })),
    ...(product && !big ? [{ letter: " ", sub: true }, ...product.split("").map((letter) => ({ letter, sub: true }))] : []),
  ];
  const t = translator(lang);
  const to = (path: string) => storeSiteLink(href(lang, path), origin);
  const other: Lang = lang === "bn" ? "en" : "bn";
  return (
    <footer className="site-footer">
      <div className="wrap foot-top">
        <div className="foot-intro">
          <p className="foot-statement">{t("Software for everyday work.")}</p>
          <p className="foot-tagline">Futels: Future Intelligence Tools.</p>
          <ul className="foot-social" aria-label={t("Futels on social media")}>
            {SOCIAL_LINKS.map((link) => {
              const Icon = SOCIAL_ICONS[link.network];
              const own = link.network === "instagram" && instagram;
              const url = own ? `https://www.instagram.com/${PRODUCT_INSTAGRAM[instagram]}` : link.href;
              const who = own && product ? `Futels ${product}` : "Futels";
              return (
                <li key={link.network}>
                  <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`${who} on ${link.label}`} title={own ? `@${PRODUCT_INSTAGRAM[instagram]}` : link.label}>
                    <Icon />
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
        <nav className="foot-cols" aria-label={t("Footer")}>
          {COLUMNS.map((column) => (
            <div key={column.title}>
              <p className="foot-label">{t(column.title)}</p>
              <ul>
                {column.links.map((link) => (
                  <li key={link.href}>
                    {isAppPage(link.href) ? <Link href={to(link.href)}>{t(link.label)}</Link> : <a href={storeSiteLink(link.href, origin)}>{t(link.label)}</a>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="wrap">
        <div className={big ? "giant" : "giant giant-small"} aria-hidden="true" data-reveal>
          {icon && !big ? (
            // eslint-disable-next-line @next/next/no-img-element -- a small static SVG
            <img className="giant-mark giant-icon" src={`/icons/products/${icon}-mark.svg`} alt="" width={70} height={76} />
          ) : (
            <LogoMark className="giant-mark" />
          )}
          {letters.map(({ letter, sub }, i) =>
            letter === " " ? (
              <span key={i} className="giant-gap" />
            ) : (
              <span key={i} className={sub ? "giant-letter giant-sub" : "giant-letter"} style={{ "--i": i + 2 } as CSSProperties}>
                {letter}
              </span>
            ),
          )}
        </div>
      </div>
      <div className="foot-bottom">
        <div className="wrap foot-bottom-row">
          <span className="mono">&copy; {new Date().getFullYear()} Futels Technology &middot; {t("Made in Bangladesh")}</span>
          <span className="foot-bottom-links">
            <Link href={to("/privacy")}>{t("Privacy")}</Link>
            <Link href={to("/terms")}>{t("Terms")}</Link>
            <Link href={to("/refund")}>{t("Refunds")}</Link>
            <a href={other === "en" ? "/en" : "/"} hrefLang={other} lang={other}>{other === "bn" ? "বাংলা" : "English"}</a>
            <a href="mailto:support@futels.tech">support@futels.tech</a>
          </span>
        </div>
      </div>
    </footer>
  );
}
