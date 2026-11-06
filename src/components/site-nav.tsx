"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ProductName, Wordmark } from "@/components/logo";
import { PRODUCT_LINES, STATUS_LABEL } from "@/lib/products";

const PRODUCTS = PRODUCT_LINES;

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

// "/#…" so the links also work from the legal and trust pages.
const LINKS: { href: string; label: string; isNew?: boolean }[] = [
  { href: "/#product-finance", label: "Finance" },
  { href: "/work", label: "Work" },
  { href: "/news", label: "News" },
  { href: "/#approach", label: "Approach" },
  { href: "/#about", label: "Team" },
  { href: "/#faq", label: "FAQ" },
];

export function SiteNav() {
  const [productOpen, setProductOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const signedIn = useSyncExternalStore(noSubscribe, hasSignInCookie, () => false);
  const headerRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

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

  useEffect(() => {
    document.documentElement.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [mobileOpen]);

  const close = () => {
    setProductOpen(false);
    setMobileOpen(false);
  };

  return (
    <header
      ref={headerRef}
      className="site-nav"
      data-raised={productOpen || mobileOpen ? "" : undefined}
      data-floating={scrolled && !productOpen && !mobileOpen ? "" : undefined}
    >
      <div className="nav-bar">
        <Link className="brand" href="/" aria-label="Futels home" onClick={close}>
          <Wordmark size={19} />
        </Link>

        <nav className="nav-main" aria-label="Primary">
          <button
            ref={triggerRef}
            type="button"
            className="nav-trigger"
            aria-expanded={productOpen}
            aria-controls="nav-product"
            onClick={() => setProductOpen((open) => !open)}
          >
            Product
            <ChevronDown />
          </button>
          <ul className="nav-links">
            {LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} onClick={close}>
                  {link.label}
                  {link.isNew && <span className="nav-new" title="In development"><span className="sr-only"> (in development)</span></span>}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="nav-actions">
          {signedIn ? (
            <Link className="nav-login" href="/dashboard" onClick={close}>Dashboard</Link>
          ) : (
            <Link className="nav-login" href="/login" onClick={close}>Log in</Link>
          )}
          <Link className="pill pill-dark nav-cta" href="/contact" onClick={close}>
            Contact us
          </Link>
          <button
            type="button"
            className="nav-menu-btn"
            aria-expanded={mobileOpen}
            aria-controls="nav-mobile"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            onClick={() => {
              setMobileOpen((open) => !open);
              setProductOpen(false);
            }}
          >
            <span className="burger" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div id="nav-product" className="nav-panel" hidden={!productOpen}>
        <div className="panel-inner">
          <div className="panel-intro">
            <p className="panel-title">Software for everyday work.</p>
            <Link className="pill pill-soft" href="/#tools" onClick={close}>All products</Link>
          </div>
          <div className="panel-list">
            <p className="panel-label">Products</p>
            <div className="panel-grid">
              {PRODUCTS.map((product) => (
                  <Link key={product.key} className="panel-item" href={product.href} onClick={close}>
                    <span>
                      <span className="panel-item-title">
                        <span className="sr-only">{product.name}</span>
                        <span aria-hidden="true"><ProductName size={17}>{product.brand}</ProductName></span> <span className={`panel-tag tag-${product.status}`}>{STATUS_LABEL[product.status]}</span>
                      </span>
                      <span className="panel-item-desc">{product.summary}</span>
                    </span>
                  </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="nav-scrim" hidden={!productOpen} aria-hidden="true" onClick={close} />

      <div id="nav-mobile" className="nav-sheet" hidden={!mobileOpen}>
        <ul>
          {PRODUCTS.map((product) => (
            <li key={product.key}>
              <Link href={product.href} onClick={close}>
                <span className="sr-only">{product.name}</span>
                <span aria-hidden="true"><ProductName size={18}>{product.brand}</ProductName></span> <span className={`panel-tag tag-${product.status}`}>{STATUS_LABEL[product.status]}</span>
              </Link>
            </li>
          ))}
          {LINKS.map((link) => (
            <li key={link.href}><Link href={link.href} onClick={close}>{link.label}</Link></li>
          ))}
          <li><Link href="/contact" onClick={close}>Contact</Link></li>
          {signedIn ? (
            <li><Link href="/dashboard" onClick={close}>Dashboard</Link></li>
          ) : (
            <li><Link href="/login" onClick={close}>Log in</Link></li>
          )}
        </ul>
        <Link className="pill pill-dark sheet-cta" href="/contact" onClick={close}>Contact us</Link>
      </div>
    </header>
  );
}

function ChevronDown() {
  return (
    <svg className="nav-chevron" viewBox="0 0 20 20" fill="none" width="14" height="14" aria-hidden="true">
      <path d="M5 7.5l5 5 5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
