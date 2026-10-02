"use client";

import { useEffect, useRef, useState } from "react";
import { Wordmark } from "@/components/logo";
import { CapIcon, CheckIcon, CodeIcon, LeafIcon, ShieldIcon, SparkleIcon } from "@/components/icons";
import { FIRST_TOOL, PRODUCT_LINES, STATUS_LABEL, type Product } from "@/lib/products";

const PRODUCTS = [FIRST_TOOL, ...PRODUCT_LINES];
const PRODUCT_ICONS: Record<Product["key"], typeof CheckIcon> = {
  approvals: CheckIcon,
  ai: SparkleIcon,
  education: CapIcon,
  developer: CodeIcon,
  agriculture: LeafIcon,
  security: ShieldIcon,
};

const LINKS = [
  { href: "#how", label: "How it works" },
  { href: "#log", label: "Build log" },
  { href: "#approach", label: "Approach" },
  { href: "#faq", label: "FAQ" },
];

export function SiteNav() {
  const [productOpen, setProductOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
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
        <a className="brand" href="#top" aria-label="Futels home" onClick={close}>
          <Wordmark size={19} />
        </a>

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
                <a href={link.href} onClick={close}>{link.label}</a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="nav-actions">
          <a className="pill pill-dark nav-cta" href="#contact" onClick={close}>
            Get early access
          </a>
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
            <p className="panel-title">Small, sharp software, one product at a time.</p>
            <a className="pill pill-soft" href="#tools" onClick={close}>All products</a>
          </div>
          <div className="panel-list">
            <p className="panel-label">Products</p>
            <div className="panel-grid">
              {PRODUCTS.map((product) => {
                const Icon = PRODUCT_ICONS[product.key];
                return (
                  <a key={product.key} className="panel-item" href={product.href} onClick={close}>
                    <span className="panel-icon"><Icon /></span>
                    <span>
                      <span className="panel-item-title">
                        {product.name} <span className={`panel-tag tag-${product.status}`}>{STATUS_LABEL[product.status]}</span>
                      </span>
                      <span className="panel-item-desc">{product.summary}</span>
                    </span>
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      </div>
      <div className="nav-scrim" hidden={!productOpen} aria-hidden="true" onClick={close} />

      <div id="nav-mobile" className="nav-sheet" hidden={!mobileOpen}>
        <ul>
          {PRODUCTS.map((product) => (
            <li key={product.key}>
              <a href={product.href} onClick={close}>
                {product.name} <span className={`panel-tag tag-${product.status}`}>{STATUS_LABEL[product.status]}</span>
              </a>
            </li>
          ))}
          {LINKS.map((link) => (
            <li key={link.href}><a href={link.href} onClick={close}>{link.label}</a></li>
          ))}
          <li><a href="#contact" onClick={close}>Contact</a></li>
        </ul>
        <a className="pill pill-dark sheet-cta" href="#contact" onClick={close}>Get early access</a>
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
