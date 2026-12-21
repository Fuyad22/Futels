"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { Token } from "@/lib/docs-highlight";

// A code sample in the developer docs: optional tabs (cURL / JavaScript / Python…), a Copy button, highlighted
// code (tokens come from lib/docs-highlight.ts on the server). The chosen language is remembered and every block on
// the page switches with it, the way the big API docs do.

export type Sample = { label: string; code: string; tokens: Token[] };

const KEY = "futels-docs-lang";
const EVENT = "futels-docs-lang";

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}
const read = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

export function CodeBlock({ samples, title, copyLabel, copiedLabel }: { samples: Sample[]; title?: string; copyLabel: string; copiedLabel: string }) {
  const preferred = useSyncExternalStore(subscribe, read, () => null);
  const index = Math.max(0, samples.findIndex((s) => s.label === preferred));
  const sample = samples[index];
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);

  const choose = (label: string) => {
    try {
      localStorage.setItem(KEY, label);
    } catch {
      // private mode: the tab still changes on this block
    }
    window.dispatchEvent(new Event(EVENT));
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(sample.code);
    } catch {
      const area = document.createElement("textarea");
      area.value = sample.code;
      document.body.append(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    setCopied(true);
  };

  return (
    <div className="doc-code">
      <div className="doc-code-bar">
        {samples.length > 1 ? (
          <div className="doc-code-tabs" role="tablist">
            {samples.map((s, i) => (
              <button key={s.label} type="button" role="tab" aria-selected={i === index} onClick={() => choose(s.label)}>
                {s.label}
              </button>
            ))}
          </div>
        ) : (
          <span className="doc-code-title">{title ?? sample.label}</span>
        )}
        <button type="button" className="doc-copy" onClick={copy} aria-label={copied ? copiedLabel : `${copyLabel}: ${title ?? sample.label}`}>
          {copied ? (
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          ) : (
            <svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5" y="5" width="8.5" height="8.5" rx="2" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M10.5 3.2V3a1.5 1.5 0 0 0-1.5-1.5H3A1.5 1.5 0 0 0 1.5 3v6A1.5 1.5 0 0 0 3 10.5h.2" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
          )}
          <span>{copied ? copiedLabel : copyLabel}</span>
        </button>
      </div>
      {title && samples.length > 1 && <p className="doc-code-sub">{title}</p>}
      <pre tabIndex={0}>
        <code>
          {sample.tokens.map(([kind, text], i) => (kind ? <span key={i} className={`t-${kind}`}>{text}</span> : text))}
        </code>
      </pre>
    </div>
  );
}
