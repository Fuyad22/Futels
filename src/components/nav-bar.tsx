"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { Link } from "@/components/link";
import { ProductName, Wordmark } from "@/components/logo";
import { href, isAppPage, switchHref, type Lang } from "@/lib/i18n-paths";
import type { ProductStatus } from "@/lib/products";
import { storeSiteLink } from "@/lib/store-host";

// The site's top bar. Its text arrives already translated (see site-nav.tsx), so the
// Bangla dictionary stays on the server.

export type NavProduct = { key: string; name: string; brand: string; status: ProductStatus; statusLabel: string; summary: string; href: string };
export type NavLink = { href: string; label: string };
export type NavLabels = {
  home: string;
  primary: string;
  product: string;
  products: string;
  allProducts: string;
  tagline: string;
  logIn: string;
  dashboard: string;
  contactUs: string;
  contact: string;
  openMenu: string;
  closeMenu: string;
};

/** A product's page: next/link where that works, a full page load where it doesn't. */
function ProductLink({ product, ...rest }: { product: NavProduct; className?: string; onClick: () => void; children: ReactNode }) {
  return isAppPage(product.href) ? <Link href={product.href} {...rest} /> : <a href={product.href} {...rest} />;
}

// Signed in or not, read from Clerk's __client_uat cookie (a sign-in timestamp, "0" when
// signed out) instead of loading Clerk on every public page. A stale cookie only means the
// Dashboard link sends someone to the login page.
const noSubscribe = () => () => {};
function hasSignInCookie() {
  return document.cookie.split("; ").some((pair) => {
    const [name, value] = pair.split("=");
    return name.startsWith("__client_uat") && Boolean(value) && value !== "0";
  });
}

export function NavBar({ lang, labels, links, products, origin }: { lang: Lang; labels: NavLabels; links: NavLink[]; products: NavProduct[]; origin?: string }) {
  const [productOpen, setProductOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  // The two hidden parts of the menu are built when they are first opened. Built with every page, they were 170 elements a
  // phone had to read before showing anything. The footer has the same links for search engines and without JavaScript.
  const [productBuilt, setProductBuilt] = useState(false);
  const [mobileBuilt, setMobileBuilt] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const signedIn = useSyncExternalStore(noSubscribe, hasSignInCookie, () => false);
  const pathname = usePathname();
  const headerRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const glassRef = useRef<HTMLSpanElement>(null);
  const other: Lang = lang === "bn" ? "en" : "bn";
  // On the store's own address the language switch stays on the store: its root is the Bangla store, /en the English one.
  const switchTo = origin ? (other === "en" ? "/en" : "/") : switchHref(pathname, other);
  const switchLabel = other === "bn" ? "বাংলা" : "English";
  // On the store's own address (see lib/store-host.ts) links to the rest of the site are absolute.
  const h = (path: string) => storeSiteLink(path, origin);
  // Log in, then come back to this page (not the dashboard). Not from the login pages themselves, and not on the
  // store's own address, whose pages the login can't send people back to.
  const backHere = !origin && pathname && !/^\/(en\/)?(login|signup)(\/|$)/.test(pathname);
  const loginHref = backHere ? `/login?next=${encodeURIComponent(pathname)}` : h("/login");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!productOpen && !mobileOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setProductOpen(false);
      setMobileOpen(false);
      triggerRef.current?.focus();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) setProductOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [productOpen, mobileOpen]);

  // The open menu starts right under the bar, wherever the bar is (the "বাংলায় পড়ুন" line can
  // sit above it at the top of the page). Measured before paint, so nothing jumps.
  useLayoutEffect(() => {
    const header = headerRef.current;
    if (!header || (!productOpen && !mobileOpen)) return;
    header.style.setProperty("--nav-bottom", `${Math.max(0, Math.round(header.getBoundingClientRect().bottom))}px`);
  }, [productOpen, mobileOpen]);

  useEffect(() => {
    document.documentElement.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [mobileOpen]);

  // Glass highlight that slides under the hovered menu item (mouse only; styled in
  // marketing.css). It only moves with transform/width/opacity, so it costs nothing while
  // scrolling and never touches the rest of the page.
  const moveGlass = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse") return;
    const main = mainRef.current;
    const glass = glassRef.current;
    const item = (event.target as Element).closest<HTMLElement>(".nav-trigger, .nav-links a");
    if (!main || !glass || !item) return;
    const x = item.getBoundingClientRect().left - main.getBoundingClientRect().left;
    const first = !glass.hasAttribute("data-show");
    if (first) glass.style.transition = "none"; // appear in place, then glide between items
    glass.style.setProperty("--gx", `${x}px`);
    glass.style.setProperty("--gw", `${item.offsetWidth}px`);
    if (first) {
      void glass.offsetWidth;
      glass.style.transition = "";
    }
    glass.setAttribute("data-show", "");
  };
  const hideGlass = () => glassRef.current?.removeAttribute("data-show");

  const close = () => {
    setProductOpen(false);
    setMobileOpen(false);
  };

  return (
    <>
    <header
      ref={headerRef}
      className="site-nav"
      data-raised={productOpen || mobileOpen ? "" : undefined}
      data-floating={scrolled && !productOpen && !mobileOpen ? "" : undefined}
    >
      <div className="nav-bar">
        <Link className="brand" href={h(href(lang, "/"))} aria-label={labels.home} onClick={close}>
          <Wordmark size={19} />
        </Link>

        <nav ref={mainRef} className="nav-main" aria-label={labels.primary} onPointerOver={moveGlass} onPointerLeave={hideGlass}>
          <span ref={glassRef} className="nav-glass" aria-hidden="true" />
          <button
            ref={triggerRef}
            type="button"
            className="nav-trigger"
            aria-expanded={productOpen}
            aria-controls="nav-product"
            onClick={() => {
              setProductBuilt(true);
              setProductOpen((open) => !open);
            }}
          >
            {labels.product}
            <ChevronDown />
          </button>
          <ul className="nav-links">
            {links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} onClick={close}>{link.label}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="nav-actions">
          <Link className="nav-lang" href={switchTo} hrefLang={other} lang={other} onClick={close}>
            {switchLabel}
          </Link>
          {signedIn ? (
            /* A plain link (a full page load): only that lets Clerk renew a login token that has run out. */
            <a className="nav-login" href={h("/dashboard")} onClick={close}>{labels.dashboard}</a>
          ) : (
            <Link className="nav-login" href={loginHref} onClick={close}>{labels.logIn}</Link>
          )}
          <Link className="pill pill-dark nav-cta" href={h(href(lang, "/contact"))} onClick={close}>
            {labels.contactUs}
          </Link>
          <button
            type="button"
            className="nav-menu-btn"
            aria-expanded={mobileOpen}
            aria-controls="nav-mobile"
            aria-label={mobileOpen ? labels.closeMenu : labels.openMenu}
            onClick={() => {
              setMobileBuilt(true);
              setMobileOpen((open) => !open);
              setProductOpen(false);
            }}
          >
            <span className="burger" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div id="nav-product" className="nav-panel" hidden={!productOpen}>
        {productBuilt && (
          <div className="panel-inner">
            <div className="panel-intro">
              <p className="panel-title">{labels.tagline}</p>
              <Link className="pill pill-soft" href={h(href(lang, "/#tools"))} onClick={close}>{labels.allProducts}</Link>
            </div>
            <div className="panel-list">
              <p className="panel-label">{labels.products}</p>
              <div className="panel-grid">
                {products.map((product) => (
                  <ProductLink key={product.key} className="panel-item" product={product} onClick={close}>
                    <span>
                      <span className="panel-item-title">
                        <span className="sr-only">{product.name}</span>
                        <span aria-hidden="true"><ProductName size={17}>{product.brand}</ProductName></span> <span className={`panel-tag tag-${product.status}`}>{product.statusLabel}</span>
                      </span>
                      <span className="panel-item-desc">{product.summary}</span>
                    </span>
                  </ProductLink>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="nav-scrim" hidden={!productOpen} aria-hidden="true" onClick={close} />

      <div id="nav-mobile" className="nav-sheet" hidden={!mobileOpen}>
        {mobileBuilt && (
          <>
            <ul>
              <li>
                <Link href={switchTo} hrefLang={other} lang={other} onClick={close}>
                  <span aria-hidden="true">🌐 </span>{switchLabel}
                </Link>
              </li>
              {products.map((product) => (
                <li key={product.key}>
                  <ProductLink product={product} onClick={close}>
                    <span className="sr-only">{product.name}</span>
                    <span aria-hidden="true"><ProductName size={18}>{product.brand}</ProductName></span> <span className={`panel-tag tag-${product.status}`}>{product.statusLabel}</span>
                  </ProductLink>
                </li>
              ))}
              {links.map((link) => (
                <li key={link.href}><Link href={link.href} onClick={close}>{link.label}</Link></li>
              ))}
              <li><Link href={h(href(lang, "/contact"))} onClick={close}>{labels.contact}</Link></li>
              {signedIn ? (
                <li><a href={h("/dashboard")} onClick={close}>{labels.dashboard}</a></li>
              ) : (
                <li><Link href={loginHref} onClick={close}>{labels.logIn}</Link></li>
              )}
            </ul>
            <Link className="pill pill-dark sheet-cta" href={h(href(lang, "/contact"))} onClick={close}>{labels.contactUs}</Link>
          </>
        )}
      </div>
    </header>
    </>
  );
}

function ChevronDown() {
  return (
    <svg className="nav-chevron" viewBox="0 0 20 20" fill="none" width="14" height="14" aria-hidden="true">
      <path d="M5 7.5l5 5 5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
