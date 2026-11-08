"use client";

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ArrowRightIcon } from "@/components/icons";

/** One tab of services, already translated on the server (components/pages/futels-web.tsx). */
export type ExplorerGroup = {
  slug: string;
  title: string;
  intro: string;
  demo: ReactNode;
  services: { slug: string; name: string; summary: string; includes: string[] }[];
};

// A simple line icon per service (24×24, drawn with the text colour; no image files).
const ICONS: Record<string, string> = {
  "web-development": "M3 5h18v14H3zM3 9h18M6.5 7h.01M9 7h.01",
  "web-apps": "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  android: "M7.5 3h9a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2",
  frontend: "M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 6l-3 12",
  backend: "M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6",
  "web-design": "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z",
  "ui-ux": "M5 3l14 7-6 2-2 6z",
  "responsive-design": "M2 5h13v10H2zM6 19h5M18 8h4v12h-4z",
  seo: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4",
  "meta-ads": "M3 11v2a1 1 0 0 0 1 1h3l6 4V6L7 10H4a1 1 0 0 0-1 1zM17 9a4 4 0 0 1 0 6",
  "google-ads": "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 11.5v1",
  analytics: "M3 20h18M7 16v-4M12 16V8M17 16V5",
  speed: "M13 2L4 14h7l-1 8 9-12h-7z",
  sslcommerz: "M3 6h18v12H3zM3 10h18M7 15h4",
  security: "M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6zM9.5 12l2 2 3.5-4",
};

export type ExplorerLabels = {
  groups: string;
  hint: string;
  add: string;
  added: string;
  selected: string; // "{n} selected"
  clear: string;
  quote: string;
};

/**
 * The Futels Web services as tabs, with a picker: tap the services you need, then "Get a quote"
 * opens the contact form with them already written in. Without JavaScript every tab shows
 * (the <noscript> style below) and the quote button at the end of the page still works.
 */
export function WebExplorer({ groups, labels, lang, quoteHref }: { groups: ExplorerGroup[]; labels: ExplorerLabels; lang: "en" | "bn"; quoteHref: string }) {
  const [active, setActive] = useState(groups[0]?.slug ?? "");
  const [picked, setPicked] = useState<string[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const glassRef = useRef<HTMLSpanElement>(null);
  const hoverRef = useRef<HTMLSpanElement>(null);

  // Mouse only: a second glass capsule follows the pointer from tab to tab (like the top menu)
  // and fades when it leaves the bar. Moves with transform/width/opacity only.
  const moveHover = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    const glass = hoverRef.current;
    const tab = (event.target as Element).closest<HTMLButtonElement>("[role=tab]");
    if (!glass || !tab) return;
    const first = !glass.hasAttribute("data-show");
    if (first) glass.style.transition = "none"; // appear in place, then glide between tabs
    glass.style.setProperty("--hx", `${tab.offsetLeft}px`);
    glass.style.setProperty("--hw", `${tab.offsetWidth}px`);
    if (first) {
      void glass.offsetWidth;
      glass.style.transition = "";
    }
    glass.toggleAttribute("data-show", true);
    glass.toggleAttribute("data-on-selected", tab.getAttribute("aria-selected") === "true");
  };
  const hideHover = () => hoverRef.current?.removeAttribute("data-show");

  // Apple-style glass capsule under the selected tab: it glides to the tab you pick. Only its
  // transform and width change, so it's as cheap as an animation gets. Measured before paint.
  useLayoutEffect(() => {
    const glass = glassRef.current;
    const place = () => {
      const tab = tabRefs.current[active];
      if (!glass || !tab) return;
      glass.style.setProperty("--tx", `${tab.offsetLeft}px`);
      glass.style.setProperty("--tw", `${tab.offsetWidth}px`);
    };
    place();
    glass?.parentElement?.setAttribute("data-glass", ""); // now the capsule takes over from the plain pill
    window.addEventListener("resize", place);
    document.fonts?.ready.then(place).catch(() => {});
    return () => window.removeEventListener("resize", place);
  }, [active]);

  // A link to /futels-web#seo (or #marketing) opens the right tab and scrolls to it.
  useEffect(() => {
    const open = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!id) return;
      const group = groups.find((g) => g.slug === id || g.services.some((s) => s.slug === id));
      if (!group) return;
      setActive(group.slug);
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start" }));
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, [groups]);

  // The demos only play while they're on screen (and never when motion is turned down).
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.target.toggleAttribute("data-play", e.isIntersecting)),
      { threshold: 0.2 }
    );
    root.querySelectorAll(".fw-demo").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // On phones the tab row scrolls sideways: keep the chosen tab in view.
  useEffect(() => {
    const tab = tabRefs.current[active];
    const row = tab?.parentElement;
    if (!tab || !row || row.scrollWidth <= row.clientWidth) return;
    const box = row.getBoundingClientRect();
    const item = tab.getBoundingClientRect();
    row.scrollTo({ left: row.scrollLeft + item.left - box.left - (box.width - item.width) / 2, behavior: "smooth" });
  }, [active]);

  const toggle = (slug: string) => setPicked((now) => (now.includes(slug) ? now.filter((s) => s !== slug) : [...now, slug]));

  // Arrow keys move between tabs (the usual tablist pattern).
  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    const to = event.key === "Home" ? 0 : event.key === "End" ? groups.length - 1 : step ? (index + step + groups.length) % groups.length : -1;
    if (to < 0) return;
    event.preventDefault();
    setActive(groups[to].slug);
    tabRefs.current[groups[to].slug]?.focus();
  };

  const count = lang === "bn" ? picked.length.toLocaleString("bn-BD") : String(picked.length);
  const href = picked.length ? `${quoteHref}&services=${picked.join(",")}` : quoteHref;

  return (
    <div ref={rootRef} className="fw-explorer" data-tone={active}>
      <noscript>
        <style>{`.fw-tabs,.fw-add,.fw-tray{display:none!important}.fw-panel[hidden]{display:block!important}`}</style>
      </noscript>
      <p className="fw-hint">{labels.hint}</p>
      <div className="fw-tabs" role="tablist" aria-label={labels.groups} onPointerOver={moveHover} onPointerLeave={hideHover}>
        <span ref={hoverRef} className="fw-tabs-hover" aria-hidden="true" />
        <span ref={glassRef} className="fw-tabs-glass" aria-hidden="true" />
        {groups.map((g, i) => (
          <button
            key={g.slug}
            ref={(el) => { tabRefs.current[g.slug] = el; }}
            type="button"
            role="tab"
            id={`fw-tab-${g.slug}`}
            aria-selected={active === g.slug}
            aria-controls={g.slug}
            tabIndex={active === g.slug ? 0 : -1}
            onClick={() => { setActive(g.slug); hoverRef.current?.toggleAttribute("data-on-selected", true); }}
            onKeyDown={(e) => onTabKey(e, i)}
          >
            {g.title}
          </button>
        ))}
      </div>

      {groups.map((g) => (
        <section key={g.slug} id={g.slug} role="tabpanel" aria-labelledby={`fw-tab-${g.slug}`} hidden={active !== g.slug} className="fw-panel" data-tone={g.slug}>
          <div className="fw-panel-head">
            <div>
              <h2 className="fw-section-title">{g.title}</h2>
              <p className="fw-group-intro">{g.intro}</p>
            </div>
            {g.demo}
          </div>
          <div className="work-grid fw-services">
            {g.services.map((s, i) => {
              const on = picked.includes(s.slug);
              return (
                <article key={s.slug} id={s.slug} className="work-card fw-card" data-picked={on ? "" : undefined} style={{ "--i": i } as React.CSSProperties}>
                  <div className="fw-card-top">
                    <span className="fw-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={ICONS[s.slug] ?? ICONS["web-development"]} /></svg>
                    </span>
                    <button type="button" className="fw-add" aria-pressed={on} aria-label={`${on ? labels.added : labels.add}: ${s.name}`} onClick={() => toggle(s.slug)}>
                      <span aria-hidden="true">{on ? "✓" : "+"}</span> {on ? labels.added : labels.add}
                    </button>
                  </div>
                  <h3 className="work-name">{s.name}</h3>
                  <p className="work-summary">{s.summary}</p>
                  <ul className="work-highlights">
                    {s.includes.map((item) => <li key={item}>{item}</li>)}
                  </ul>
                </article>
              );
            })}
          </div>
        </section>
      ))}

      <div className="fw-tray" data-open={picked.length ? "" : undefined} aria-live="polite">
        <span className="fw-tray-count">{labels.selected.replace("{n}", count)}</span>
        <button type="button" className="fw-tray-clear" onClick={() => setPicked([])} tabIndex={picked.length ? 0 : -1}>{labels.clear}</button>
        <a className="pill pill-dark fw-tray-go" href={href} tabIndex={picked.length ? 0 : -1}>
          {labels.quote} <ArrowRightIcon />
        </a>
      </div>
    </div>
  );
}
