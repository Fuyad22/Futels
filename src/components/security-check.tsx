"use client";

import { useActionState, useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowRightIcon } from "@/components/icons";
import { Turnstile } from "@/components/turnstile";
import { securityCheckAction, type SecurityCheckState, type ShownCheck } from "@/lib/security-actions";
import type { Lang } from "@/lib/i18n-paths";

const INITIAL: SecurityCheckState = { status: "idle" };
const RECENT_KEY = "futels-security-recent";

/** The checker's text, translated on the server (components/pages/futels-security.tsx). */
export type SecurityCheckLabels = {
  label: string;
  placeholder: string;
  check: string;
  checking: string;
  tryLabel: string;
  recentLabel: string;
  steps: string[];
  resultFor: string;
  checkedAt: string;
  score: string;
  groups: Record<ShownCheck["group"], string>;
  statuses: Record<ShownCheck["status"], string>;
  counts: { fail: string; warn: string; pass: string; info: string };
  filters: { all: string; fix: string; good: string; notes: string };
  howToFix: string;
  summaryGood: string;
  summaryWork: string;
  summaryBad: string;
  fixTitle: string;
  fixBody: string;
  fixCta: string;
  fixHref: string;
  again: string;
  copy: string;
  copied: string;
  share: string;
  shared: string;
  nothingHere: string;
};

type Filter = "all" | "fix" | "good" | "notes";
const ORDER: ShownCheck["group"][] = ["connection", "headers", "content", "cookies", "email"];
const RANK: Record<ShownCheck["status"], number> = { fail: 0, warn: 1, info: 2, pass: 3 };
const FILTER: Record<Filter, (c: ShownCheck) => boolean> = {
  all: () => true,
  fix: (c) => c.status === "fail" || c.status === "warn",
  good: (c) => c.status === "pass",
  notes: (c) => c.status === "info",
};

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function readRecent(): string[] {
  try {
    const list = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === "string").slice(0, 5) : [];
  } catch {
    return [];
  }
}

function StatusIcon({ status }: { status: ShownCheck["status"] }) {
  const d = {
    pass: "M5 10.5l3.2 3.2L15 7",
    warn: "M10 6v5M10 14h.01",
    fail: "M6.5 6.5l7 7M13.5 6.5l-7 7",
    info: "M10 9v5M10 6h.01",
  }[status];
  return (
    <span className={`sec-icon sec-${status}`} aria-hidden="true">
      <svg viewBox="0 0 20 20" width="14" height="14"><path d={d} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" /></svg>
    </span>
  );
}

/** The animated score ring: the arc grows and the number counts up to the score. */
function ScoreRing({ score, grade, label }: { score: number; grade: string; label: string }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (reducedMotion()) {
      const id = requestAnimationFrame(() => setShown(score));
      return () => cancelAnimationFrame(id);
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 1100);
      setShown(Math.round(score * (1 - Math.pow(1 - t, 3))));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [score]);
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <div className={`sec-ring sec-ring-${grade}`} role="img" aria-label={`${label}: ${score}/100, ${grade}`}>
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r={r} className="sec-ring-track" />
        <circle cx="60" cy="60" r={r} className="sec-ring-bar" style={{ strokeDasharray: c, strokeDashoffset: c * (1 - shown / 100) }} />
      </svg>
      <span className="sec-ring-grade" aria-hidden="true">{grade}</span>
      <span className="sec-ring-score" aria-hidden="true">{shown}</span>
    </div>
  );
}

/** While the check runs: a scanning shield and the steps ticking along. */
function Scanning({ steps, host }: { steps: string[]; host: string }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setStep((s) => Math.min(s + 1, steps.length - 1)), 900);
    return () => clearInterval(id);
  }, [steps.length]);
  return (
    <div className="sec-scanning" role="status" aria-live="polite">
      <div className="sec-scan-shield" aria-hidden="true">
        <svg viewBox="0 0 64 72"><path d="M32 3 6 13v19c0 17 11 30 26 37 15-7 26-20 26-37V13L32 3Z" /></svg>
        <span className="sec-scan-beam" />
      </div>
      <div className="sec-scan-text">
        <p className="sec-scan-host">{host}</p>
        <ol className="sec-steps">
          {steps.map((label, i) => (
            <li key={label} className={i < step ? "is-done" : i === step ? "is-now" : ""}>
              <span className="sec-step-dot" aria-hidden="true" />
              {label}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

export function SecurityCheck({ lang, labels, examples }: { lang: Lang; labels: SecurityCheckLabels; examples: string[] }) {
  const [state, action, pending] = useActionState(securityCheckAction, INITIAL);
  const [filter, setFilter] = useState<Filter>("all");
  const [recent, setRecent] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [typed, setTyped] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const run = (site: string) => {
    if (!inputRef.current || !formRef.current) return;
    inputRef.current.value = site;
    setTyped(site);
    formRef.current.requestSubmit();
  };

  // Recent checks (this browser only), and ?url=… opens with that site checked.
  useEffect(() => {
    const list = readRecent();
    const site = new URLSearchParams(window.location.search).get("url");
    const id = requestAnimationFrame(() => {
      setRecent(list);
      if (site) run(site.slice(0, 300));
    });
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    if (state.status !== "done") return;
    resultRef.current?.focus({ preventScroll: true });
    resultRef.current?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
    try {
      const list = [state.host, ...readRecent().filter((h) => h !== state.host)].slice(0, 5);
      localStorage.setItem(RECENT_KEY, JSON.stringify(list));
      const id = requestAnimationFrame(() => setRecent(list));
      const url = new URL(window.location.href);
      url.searchParams.set("url", state.host);
      window.history.replaceState(null, "", url);
      return () => cancelAnimationFrame(id);
    } catch {
      // private mode: no history, that's fine
    }
  }, [state]);

  const flash = (text: string) => {
    setNote(text);
    setTimeout(() => setNote(""), 2200);
  };

  const done = state.status === "done" ? state : null;
  const when = done
    ? (() => {
        // "12 November 2026, 6:25 pm" / "১২ নভেম্বর ২০২৬, ১৮:২৫" (Bangladesh time)
        const at = new Date(done.scannedAt);
        const locale = lang === "bn" ? "bn-BD" : "en-GB";
        const date = at.toLocaleDateString(locale, { timeZone: "Asia/Dhaka", day: "numeric", month: "long", year: "numeric" });
        const time = at.toLocaleTimeString(locale, { timeZone: "Asia/Dhaka", hour: "numeric", minute: "2-digit", hour12: lang !== "bn" });
        return `${date}, ${time}`;
      })()
    : "";
  const count = (status: ShownCheck["status"]) => (done ? done.checks.filter((c) => c.status === status).length : 0);
  const problems = count("fail") + count("warn");

  const copyReport = async () => {
    if (!done) return;
    const mark = { pass: "✓", warn: "!", fail: "✗", info: "i" };
    const lines = [
      `${labels.resultFor} ${done.host}: ${done.grade} (${done.score}/100), ${when}`,
      "",
      ...ORDER.flatMap((g) => {
        const items = done.checks.filter((c) => c.group === g);
        return items.length ? [labels.groups[g], ...items.map((c) => `  ${mark[c.status]} ${c.title}${c.fix && c.status !== "pass" ? `\n      ${labels.howToFix} ${c.fix}` : ""}`), ""] : [];
      }),
      window.location.href,
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      flash(labels.copied);
    } catch {}
  };
  const shareLink = async () => {
    try {
      if (navigator.share) await navigator.share({ title: `${labels.resultFor} ${done?.host}`, url: window.location.href });
      else {
        await navigator.clipboard.writeText(window.location.href);
        flash(labels.shared);
      }
    } catch {}
  };

  const scanningHost = typed.replace(/^https?:\/\//, "").replace(/\/.*$/, "");

  return (
    <div className="sec-tool">
      <form ref={formRef} className="sec-form" action={action} onSubmit={() => setFilter("all")}>
        <input type="hidden" name="lang" value={lang} />
        <input type="text" name="website" className="signup-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        <label htmlFor="sec-url" className="sr-only">{labels.label}</label>
        <span className="sec-input-wrap">
          <svg className="sec-input-icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2 3.5 4.6v5c0 4 2.8 7.2 6.5 8.4 3.7-1.2 6.5-4.4 6.5-8.4v-5L10 2Z" /></svg>
          <input
            ref={inputRef} id="sec-url" name="url" type="text" inputMode="url" autoComplete="url" required maxLength={300}
            placeholder={labels.placeholder} defaultValue={state.status === "idle" ? "" : state.url} className="sec-input"
            spellCheck={false} autoCapitalize="off" onChange={(e) => setTyped(e.target.value)}
          />
        </span>
        <button type="submit" className="pill pill-dark pill-lg sec-submit" disabled={pending}>
          {pending ? labels.checking : labels.check}
          <ArrowRightIcon />
        </button>
        <Turnstile appearance="interaction-only" size="flexible" />
      </form>

      <div className="sec-suggest">
        <span>{recent.length ? labels.recentLabel : labels.tryLabel}</span>
        {(recent.length ? recent : examples).map((site) => (
          <button key={site} type="button" className="sec-chip" onClick={() => run(site)} disabled={pending}>{site}</button>
        ))}
      </div>

      {pending && <Scanning steps={labels.steps} host={scanningHost} />}
      {state.status === "error" && !pending && <p className="contact-error sec-error" role="alert">{state.message}</p>}

      {done && !pending && (
        <div ref={resultRef} tabIndex={-1} className="sec-result" aria-labelledby="sec-result-title" key={done.at}>
          <div className="sec-summary">
            <ScoreRing score={done.score} grade={done.grade} label={labels.score} />
            <div className="sec-summary-text">
              <p className="sec-for">{labels.resultFor}</p>
              <h2 id="sec-result-title" className="sec-host">{done.host}</h2>
              <p className="sec-meta">{labels.score} {done.score}/100 · {labels.checkedAt} {when}</p>
              <p className="sec-verdict">
                {done.grade === "A" ? labels.summaryGood : done.grade === "F" ? labels.summaryBad : labels.summaryWork.replace("{count}", String(problems))}
              </p>
              <ul className="sec-counts">
                {(["fail", "warn", "pass", "info"] as const).map((s) => count(s) > 0 && (
                  <li key={s} className={`sec-count sec-count-${s}`}><strong>{count(s)}</strong> {labels.counts[s]}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="sec-toolbar">
            <div className="sec-filters" role="tablist" aria-label={labels.filters.all}>
              {(Object.keys(FILTER) as Filter[]).map((f) => {
                const n = done.checks.filter(FILTER[f]).length;
                if (f !== "all" && !n) return null;
                return (
                  <button key={f} type="button" role="tab" aria-selected={filter === f} className="sec-filter" onClick={() => setFilter(f)}>
                    {labels.filters[f]} <span>{n}</span>
                  </button>
                );
              })}
            </div>
            <div className="sec-actions">
              <button type="button" className="sec-action" onClick={copyReport}>{labels.copy}</button>
              <button type="button" className="sec-action" onClick={shareLink}>{labels.share}</button>
            </div>
          </div>
          <p className="sec-flash" role="status">{note}</p>

          {ORDER.map((group) => {
            const items = done.checks.filter((c) => c.group === group && FILTER[filter](c)).sort((a, b) => RANK[a.status] - RANK[b.status]);
            if (!items.length) return null;
            return (
              <section key={`${group}-${filter}`} className="sec-group" aria-label={labels.groups[group]}>
                <h3>{labels.groups[group]}</h3>
                <ul>
                  {items.map((c, i) => (
                    <li key={c.id} className={`sec-check sec-check-${c.status}`} style={{ "--i": i } as CSSProperties}>
                      <details open={c.status === "fail" || c.status === "warn"}>
                        <summary>
                          <StatusIcon status={c.status} />
                          <span className="sec-check-title">
                            <span className="sr-only">{labels.statuses[c.status]}: </span>
                            {c.title}
                          </span>
                          <span className="sec-chevron" aria-hidden="true" />
                        </summary>
                        <div className="sec-check-body">
                          <p className="sec-check-detail">{c.detail}</p>
                          {c.fix && c.status !== "pass" && (
                            <p className="sec-fix"><span>{labels.howToFix}</span> <code>{c.fix}</code></p>
                          )}
                        </div>
                      </details>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
          {!done.checks.some(FILTER[filter]) && <p className="sec-empty">{labels.nothingHere}</p>}

          <div className="sec-upsell">
            <div>
              <h3>{problems > 0 ? labels.fixTitle : labels.again}</h3>
              {problems > 0 && <p>{labels.fixBody}</p>}
            </div>
            {problems > 0 ? (
              <a className="pill pill-dark" href={labels.fixHref}>{labels.fixCta} <ArrowRightIcon /></a>
            ) : (
              <button type="button" className="pill pill-dark" onClick={() => { inputRef.current?.focus(); inputRef.current?.select(); }}>{labels.again}</button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
