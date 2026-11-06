import type { CSSProperties } from "react";
import Link from "next/link";
import { FacebookIcon, InstagramIcon } from "@/components/icons";
import { LogoMark } from "@/components/logo";
import { PRODUCT_LINES } from "@/lib/products";
import { SOCIAL_LINKS } from "@/lib/social";

const SOCIAL_ICONS = { instagram: InstagramIcon, facebook: FacebookIcon };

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
      { href: "/work", label: "Work" },
      { href: "/futels-web", label: "Website services" },
      { href: "/#approach", label: "Approach" },
      { href: "/founder", label: "Founder" },
      { href: "/#log", label: "Build log" },
      { href: "/#faq", label: "FAQ" },
      { href: "/contact", label: "Contact" },
    ],
  },
  {
    title: "Trust",
    links: [
      { href: "/trust", label: "Trust & security" },
      { href: "/privacy", label: "Privacy policy" },
      { href: "/terms", label: "Terms of service" },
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

/** Site-wide footer for the marketing, legal and trust pages. */
export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap foot-top">
        <div className="foot-intro">
          <p className="foot-statement">Software for everyday work.</p>
          <p className="foot-tagline">Futels: Future Intelligence Tools.</p>
          <ul className="foot-social" aria-label="Futels on social media">
            {SOCIAL_LINKS.map((link) => {
              const Icon = SOCIAL_ICONS[link.network];
              return (
                <li key={link.network}>
                  <a href={link.href} target="_blank" rel="noopener noreferrer" aria-label={`Futels on ${link.label}`} title={link.label}>
                    <Icon />
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
        <nav className="foot-cols" aria-label="Footer">
          {COLUMNS.map((column) => (
            <div key={column.title}>
              <p className="foot-label">{column.title}</p>
              <ul>
                {column.links.map((link) => (
                  <li key={link.href}>
                    {isAppPage(link.href) ? <Link href={link.href}>{link.label}</Link> : <a href={link.href}>{link.label}</a>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="wrap">
        <div className="giant" aria-hidden="true" data-reveal>
          <LogoMark className="giant-mark" />
          {"Futels".split("").map((letter, i) => (
            <span key={i} className="giant-letter" style={{ "--i": i + 2 } as CSSProperties}>
              {letter}
            </span>
          ))}
        </div>
      </div>
      <div className="foot-bottom">
        <div className="wrap foot-bottom-row">
          <span className="mono">&copy; {new Date().getFullYear()} Futels Technology &middot; Made in Bangladesh</span>
          <span className="foot-bottom-links">
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <a href="mailto:support@futels.tech">support@futels.tech</a>
          </span>
        </div>
      </div>
    </footer>
  );
}
