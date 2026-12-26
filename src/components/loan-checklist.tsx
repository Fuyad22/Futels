"use client";

import { useSyncExternalStore } from "react";
import type { Lang } from "@/lib/i18n-paths";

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

export function LoanChecklist({ lang, items }: { lang: Lang; items: string[] }) {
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
  const [n, all] = [nf.format(done), nf.format(items.length)];
  return (
    <>
      <ul className="ffn-papers">
        {items.map((item, i) => (
          <li key={item}>
            <label>
              <input type="checkbox" checked={ticked.has(i)} onChange={() => toggle(i)} />
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" aria-hidden="true"><path d="M6.5 12.4l3.8 3.8 7.4-8.2" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
              <span>{item}</span>
            </label>
          </li>
        ))}
      </ul>
      <p className="ffn-done" aria-live="polite">
        {done === items.length
          ? lang === "bn" ? "সব তৈরি। এবার ব্যাংকে নিয়ে যান।" : "All ready. Take them to your bank."
          : lang === "bn" ? `${all}টির মধ্যে ${n}টি তৈরি` : `${n} of ${all} ready`}
      </p>
    </>
  );
}
