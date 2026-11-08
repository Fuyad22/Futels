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
    <div ref={rootRef} className="fw-explorer">
      <noscript>
        <style>{`.fw-tabs,.fw-add,.fw-tray{display:none!important}.fw-panel[hidden]{display:block!important}`}</style>
      </noscript>
      <p className="fw-hint">{labels.hint}</p>
      <div className="fw-tabs" role="tablist" aria-label={labels.groups}>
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
            onClick={() => setActive(g.slug)}
            onKeyDown={(e) => onTabKey(e, i)}
          >
            {g.title}
          </button>
        ))}
      </div>

      {groups.map((g) => (
        <section key={g.slug} id={g.slug} role="tabpanel" aria-labelledby={`fw-tab-${g.slug}`} hidden={active !== g.slug} className="fw-panel">
          <div className="fw-panel-head">
            <div>
              <h2 className="fw-section-title">{g.title}</h2>
              <p className="fw-group-intro">{g.intro}</p>
            </div>
            {g.demo}
          </div>
          <div className="work-grid fw-services">
            {g.services.map((s) => {
              const on = picked.includes(s.slug);
              return (
                <article key={s.slug} id={s.slug} className="work-card fw-card" data-picked={on ? "" : undefined}>
                  <div className="fw-card-top">
                    <h3 className="work-name">{s.name}</h3>
                    <button type="button" className="fw-add" aria-pressed={on} aria-label={`${on ? labels.added : labels.add}: ${s.name}`} onClick={() => toggle(s.slug)}>
                      <span aria-hidden="true">{on ? "✓" : "+"}</span> {on ? labels.added : labels.add}
                    </button>
                  </div>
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
