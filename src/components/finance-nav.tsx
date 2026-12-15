"use client";

import { useEffect, useRef, useState } from "react";

/** The Finance page's own section bar: it sticks under the site bar and lights up the section
 * you're reading. One IntersectionObserver, no scroll listener, so scrolling stays smooth. */
export function FinanceNav({ label, items }: { label: string; items: { id: string; label: string }[] }) {
  const [active, setActive] = useState(items[0]?.id);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const sections = items.map((i) => document.getElementById(i.id)).filter((el): el is HTMLElement => Boolean(el));
    const observer = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (hit) setActive(hit.target.id);
      },
      { rootMargin: "-35% 0px -55% 0px" },
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [items]);

  // On phones the bar scrolls sideways: keep the lit item in view.
  useEffect(() => {
    const list = listRef.current;
    const link = list?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!list || !link || list.scrollWidth <= list.clientWidth) return;
    const box = list.getBoundingClientRect();
    const item = link.getBoundingClientRect();
    list.scrollTo({ left: list.scrollLeft + item.left - box.left - (box.width - item.width) / 2, behavior: "smooth" });
  }, [active]);

  return (
    <nav className="fn-nav" aria-label={label}>
      <ul ref={listRef}>
        {items.map((item) => (
          <li key={item.id}>
            <a href={`#${item.id}`} aria-current={active === item.id ? "true" : undefined}>{item.label}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
