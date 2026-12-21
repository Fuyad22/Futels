"use client";

import { useEffect, useRef, useState } from "react";

// The developer docs' sidebar: sections and their pages, a filter box ("/" or Ctrl/⌘+K focuses it), the part
// you're reading highlighted as you scroll, and a collapsible menu on small screens.

export type NavGroup = { title: string; items: { id: string; label: string; method?: string }[] };

export function DocsNav({ groups, words }: { groups: NavGroup[]; words: { filter: string; none: string; menu: string } }) {
  const [active, setActive] = useState(groups[0]?.items[0]?.id ?? "");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const ids = groups.flatMap((g) => g.items.map((i) => i.id));
    const sections = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => el !== null);
    const onScroll = () => {
      let current = ids[0];
      for (const el of sections) if (el.getBoundingClientRect().top < 140) current = el.id;
      setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [groups]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setOpen(true);
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const q = query.trim().toLowerCase();
  const shown = groups
    .map((g) => ({ ...g, items: q ? g.items.filter((i) => `${i.label} ${i.method ?? ""} ${i.id}`.toLowerCase().includes(q)) : g.items }))
    .filter((g) => g.items.length);
  const activeLabel = groups.flatMap((g) => g.items).find((i) => i.id === active)?.label;

  return (
    <nav className={`doc-nav${open ? " is-open" : ""}`} aria-label="Docs">
      <button type="button" className="doc-nav-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>{words.menu}</span>
        <strong>{activeLabel}</strong>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
      </button>
      <div className="doc-nav-body">
        <label className="doc-filter">
          <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
          <input ref={input} type="search" placeholder={words.filter} value={query} onChange={(e) => setQuery(e.target.value)} aria-label={words.filter} />
          <kbd>/</kbd>
        </label>
        {shown.length === 0 && <p className="doc-nav-none">{words.none}</p>}
        {shown.map((g) => (
          <div key={g.title} className="doc-nav-group">
            <p>{g.title}</p>
            <ul>
              {g.items.map((item) => (
                <li key={item.id}>
                  <a href={`#${item.id}`} aria-current={item.id === active ? "location" : undefined} onClick={() => setOpen(false)}>
                    {item.method && <span className={`doc-method doc-method-${item.method.toLowerCase()}`}>{item.method}</span>}
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  );
}
