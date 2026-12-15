"use client";

import { useSyncExternalStore } from "react";

// "Papers for the bank": tick what you already have. The ticks are kept in this browser only
// (localStorage), so they're still there next visit and never leave the phone.
const KEY = "futels-finance-papers";
const EVENT = "futels-papers";

const subscribe = (onChange: () => void) => {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
};
const read = () => {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
};

export function LoanChecklist({ lang, items, progress, allDone }: { lang: "bn" | "en"; items: string[]; progress: string; allDone: string }) {
  const nf = new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-IN");
  const saved = useSyncExternalStore(subscribe, read, () => "");
  const ticked = new Set(saved.split(",").filter(Boolean).map(Number));
  const toggle = (i: number) => {
    const next = new Set(ticked);
    if (next.has(i)) next.delete(i);
    else next.add(i);
    try {
      localStorage.setItem(KEY, [...next].join(","));
    } catch {}
    window.dispatchEvent(new Event(EVENT));
  };
  const done = items.filter((_, i) => ticked.has(i)).length;
  return (
    <div className="lc">
      <div className="lc-progress" aria-live="polite">
        <span className="lc-track" aria-hidden="true"><span style={{ transform: `scaleX(${done / items.length})` }} /></span>
        <span>{done === items.length ? allDone : progress.replace("{done}", nf.format(done)).replace("{total}", nf.format(items.length))}</span>
      </div>
      <ul className="lc-list">
        {items.map((item, i) => (
          <li key={item}>
            <label>
              <input type="checkbox" checked={ticked.has(i)} onChange={() => toggle(i)} />
              <span className="lc-box" aria-hidden="true" />
              <span>{item}</span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}
