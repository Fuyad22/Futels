"use client";

import { useActionState, useEffect, useRef } from "react";
import { ArrowRightIcon } from "@/components/icons";
import { securityCheckAction, type SecurityCheckState, type ShownCheck } from "@/lib/security-actions";
import type { Lang } from "@/lib/i18n-paths";

const INITIAL: SecurityCheckState = { status: "idle" };

/** The checker's text, translated on the server (components/pages/futels-security.tsx). */
export type SecurityCheckLabels = {
  label: string;
  placeholder: string;
  check: string;
  checking: string;
  checkingNote: string;
  resultFor: string;
  checkedAt: string;
  score: string;
  groups: Record<ShownCheck["group"], string>;
  statuses: Record<ShownCheck["status"], string>;
  howToFix: string;
  summaryGood: string;
  summaryWork: string;
  summaryBad: string;
  fixTitle: string;
  fixBody: string;
  fixCta: string;
  fixHref: string;
  again: string;
};

const ORDER: ShownCheck["group"][] = ["connection", "headers", "cookies", "email"];
const RANK: Record<ShownCheck["status"], number> = { fail: 0, warn: 1, info: 2, pass: 3 };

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

export function SecurityCheck({ lang, labels }: { lang: Lang; labels: SecurityCheckLabels }) {
  const [state, action, pending] = useActionState(securityCheckAction, INITIAL);
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state.status === "done") resultRef.current?.focus();
  }, [state]);

  const url = state.status === "idle" ? "" : state.url;
  const when =
    state.status === "done"
      ? (() => {
          // "12 November 2026, 6:25 pm" / "১২ নভেম্বর ২০২৬, ১৮:২৫" (Bangladesh time)
          const at = new Date(state.scannedAt);
          const locale = lang === "bn" ? "bn-BD" : "en-GB";
          const date = at.toLocaleDateString(locale, { timeZone: "Asia/Dhaka", day: "numeric", month: "long", year: "numeric" });
          const time = at.toLocaleTimeString(locale, { timeZone: "Asia/Dhaka", hour: "numeric", minute: "2-digit", hour12: lang !== "bn" });
          return `${date}, ${time}`;
        })()
      : "";
  const problems = state.status === "done" ? state.checks.filter((c) => c.status === "fail" || c.status === "warn").length : 0;

  return (
    <div className="sec-tool">
      <form className="sec-form" action={action} key={state.status === "idle" ? 0 : state.at}>
        <input type="hidden" name="lang" value={lang} />
        <input type="text" name="website" className="signup-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        <label htmlFor="sec-url" className="sr-only">{labels.label}</label>
        <input
          id="sec-url" name="url" type="text" inputMode="url" autoComplete="url" required maxLength={300}
          placeholder={labels.placeholder} defaultValue={url} className="sec-input" spellCheck={false} autoCapitalize="off"
        />
        <button type="submit" className="pill pill-dark pill-lg sec-submit" disabled={pending}>
          {pending ? labels.checking : labels.check}
          <ArrowRightIcon />
        </button>
      </form>
      {pending && <p className="sec-note" role="status">{labels.checkingNote}</p>}
      {state.status === "error" && !pending && <p className="contact-error" role="alert">{state.message}</p>}

      {state.status === "done" && !pending && (
        <div ref={resultRef} tabIndex={-1} className="sec-result" aria-labelledby="sec-result-title">
          <div className="sec-summary">
            <div className={`sec-grade sec-grade-${state.grade}`} aria-hidden="true">{state.grade}</div>
            <div>
              <p className="sec-for">{labels.resultFor}</p>
              <h2 id="sec-result-title" className="sec-host">{state.host}</h2>
              <p className="sec-meta">
                {labels.score}: <strong>{state.score}/100</strong> · {labels.checkedAt} {when}
              </p>
              <p className="sec-verdict">
                {state.grade === "A" ? labels.summaryGood : state.grade === "F" ? labels.summaryBad : labels.summaryWork.replace("{count}", String(problems))}
              </p>
            </div>
          </div>

          {ORDER.map((group) => {
            const items = state.checks.filter((c) => c.group === group).sort((a, b) => RANK[a.status] - RANK[b.status]);
            if (!items.length) return null;
            return (
              <section key={group} className="sec-group" aria-label={labels.groups[group]}>
                <h3>{labels.groups[group]}</h3>
                <ul>
                  {items.map((c) => (
                    <li key={c.id} className={`sec-check sec-check-${c.status}`}>
                      <StatusIcon status={c.status} />
                      <div>
                        <p className="sec-check-title">
                          <span className="sr-only">{labels.statuses[c.status]}: </span>
                          {c.title}
                        </p>
                        <p className="sec-check-detail">{c.detail}</p>
                        {c.fix && c.status !== "pass" && (
                          <p className="sec-fix"><span>{labels.howToFix}</span> <code>{c.fix}</code></p>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}

          {problems > 0 && (
            <div className="sec-upsell">
              <div>
                <h3>{labels.fixTitle}</h3>
                <p>{labels.fixBody}</p>
              </div>
              <a className="pill pill-dark" href={labels.fixHref}>{labels.fixCta} <ArrowRightIcon /></a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
