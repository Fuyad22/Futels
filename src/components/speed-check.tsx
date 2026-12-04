"use client";

import { useActionState, useEffect, useRef, type CSSProperties } from "react";
import { ArrowRightIcon } from "@/components/icons";
import { Turnstile } from "@/components/turnstile";
import { speedCheckAction, type SpeedCheckState } from "@/lib/speed-actions";
import type { MetricId, Rating } from "@/lib/speed-check";
import type { Lang } from "@/lib/i18n-paths";

const INITIAL: SpeedCheckState = { status: "idle" };
const ORDER: MetricId[] = ["fcp", "lcp", "si", "tbt", "cls"];

/** The checker's text, translated on the server (components/pages/futels-web.tsx). */
export type SpeedCheckLabels = {
  label: string;
  placeholder: string;
  device: string;
  phone: string;
  computer: string;
  check: string;
  checking: string;
  checkingNote: string;
  resultFor: string;
  score: string;
  onPhone: string;
  onComputer: string;
  checkedAt: string;
  verdict: Record<Rating, string>;
  ratings: Record<Rating, string>;
  metrics: Record<MetricId, { name: string; about: string }>;
  tipsTitle: string;
  tips: Record<string, string>;
  saves: string; // "could save about {s}"
  noTips: string;
  field: string; // "… main content appears in {s}"
  source: string;
  seconds: string;
  ms: string;
  fixTitle: string;
  fixBody: string;
  fixCta: string;
  fixHref: string;
};

const band = (score: number): Rating => (score >= 90 ? "good" : score >= 50 ? "ok" : "poor");

export function SpeedCheck({ lang, labels }: { lang: Lang; labels: SpeedCheckLabels }) {
  const [state, action, pending] = useActionState(speedCheckAction, INITIAL);
  const resultRef = useRef<HTMLDivElement>(null);
  const locale = lang === "bn" ? "bn-BD" : "en-GB";

  useEffect(() => {
    if (state.status === "done") resultRef.current?.focus();
  }, [state]);

  const num = (value: number, digits: number) => value.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const secs = (ms: number) => `${num(ms / 1000, 1)} ${labels.seconds}`;
  const show = (id: MetricId, value: number) => (id === "cls" ? num(value, 2) : id === "tbt" ? `${num(Math.round(value), 0)} ${labels.ms}` : secs(value));

  const url = state.status === "idle" ? "" : state.status === "done" ? state.input : state.url;
  const strategy = state.status === "idle" ? "mobile" : state.strategy;
  const when =
    state.status === "done"
      ? (() => {
          const at = new Date(state.checkedAt);
          const date = at.toLocaleDateString(locale, { timeZone: "Asia/Dhaka", day: "numeric", month: "long", year: "numeric" });
          const time = at.toLocaleTimeString(locale, { timeZone: "Asia/Dhaka", hour: "numeric", minute: "2-digit", hour12: lang !== "bn" });
          return `${date}, ${time}`;
        })()
      : "";

  return (
    <div className="spd-tool">
      <form className="spd-form" action={action} key={state.status === "idle" ? 0 : state.at}>
        <input type="hidden" name="lang" value={lang} />
        <input type="text" name="website" className="signup-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        <div className="spd-row">
          <label htmlFor="spd-url" className="sr-only">{labels.label}</label>
          <input
            id="spd-url" name="url" type="text" inputMode="url" autoComplete="url" required maxLength={300}
            placeholder={labels.placeholder} defaultValue={url} className="sec-input spd-input" spellCheck={false} autoCapitalize="off"
          />
          <button type="submit" className="pill pill-dark pill-lg spd-submit" disabled={pending}>
            {pending ? labels.checking : labels.check}
            <ArrowRightIcon />
          </button>
        </div>
        <fieldset className="spd-device">
          <legend className="sr-only">{labels.device}</legend>
          <label><input type="radio" name="strategy" value="mobile" defaultChecked={strategy === "mobile"} /> <span>{labels.phone}</span></label>
          <label><input type="radio" name="strategy" value="desktop" defaultChecked={strategy === "desktop"} /> <span>{labels.computer}</span></label>
        </fieldset>
        <Turnstile appearance="interaction-only" size="flexible" />
      </form>

      {pending && (
        <div className="spd-wait" role="status">
          <span className="spd-wait-bar" aria-hidden="true" />
          <p>{labels.checkingNote}</p>
        </div>
      )}
      {state.status === "error" && !pending && <p className="contact-error" role="alert">{state.message}</p>}

      {state.status === "done" && !pending && (
        <div ref={resultRef} tabIndex={-1} className="spd-result" aria-labelledby="spd-result-title">
          <div className="spd-summary">
            <div className={`spd-ring spd-${band(state.score)}`} style={{ "--score": state.score } as CSSProperties} aria-hidden="true">
              <svg viewBox="0 0 120 120"><circle className="spd-ring-track" cx="60" cy="60" r="52" /><circle className="spd-ring-fill" cx="60" cy="60" r="52" /></svg>
              <span>{num(state.score, 0)}</span>
            </div>
            <div>
              <p className="sec-for">{labels.resultFor}</p>
              <h3 id="spd-result-title" className="sec-host">{state.host}</h3>
              <p className="sec-meta">
                {labels.score}: <strong>{num(state.score, 0)}/{num(100, 0)}</strong> · {state.strategy === "desktop" ? labels.onComputer : labels.onPhone} · {labels.checkedAt} {when}
              </p>
              <p className="sec-verdict">{labels.verdict[band(state.score)]}</p>
            </div>
          </div>

          <ul className="spd-metrics">
            {ORDER.map((id) => {
              const m = state.metrics.find((x) => x.id === id);
              if (!m) return null;
              return (
                <li key={id} className={`spd-metric spd-m-${m.rating}`}>
                  <div className="spd-metric-top">
                    <span className="spd-metric-name">{labels.metrics[id].name}</span>
                    <span className="spd-tag">{labels.ratings[m.rating]}</span>
                  </div>
                  <p className="spd-value">{show(id, m.value)}</p>
                  <p className="spd-about">{labels.metrics[id].about}</p>
                </li>
              );
            })}
          </ul>

          {state.field && (
            <p className={`spd-field spd-m-${state.field.rating}`}>
              {labels.field.replace("{s}", secs(state.field.lcpMs))} <span className="spd-tag">{labels.ratings[state.field.rating]}</span>
            </p>
          )}

          <section className="spd-tips" aria-labelledby="spd-tips-title">
            <h4 id="spd-tips-title">{labels.tipsTitle}</h4>
            {state.tips.length ? (
              <ol>
                {state.tips.map((tip) => (
                  <li key={tip.id}>
                    <span>{labels.tips[tip.id] ?? tip.id}</span>
                    {tip.savingsMs >= 100 && <em>{labels.saves.replace("{s}", secs(tip.savingsMs))}</em>}
                  </li>
                ))}
              </ol>
            ) : (
              <p>{labels.noTips}</p>
            )}
          </section>

          {state.score < 90 && (
            <div className="sec-upsell">
              <div>
                <h4>{labels.fixTitle}</h4>
                <p>{labels.fixBody}</p>
              </div>
              <a className="pill pill-dark" href={labels.fixHref}>{labels.fixCta} <ArrowRightIcon /></a>
            </div>
          )}
          <p className="spd-source">{labels.source}</p>
        </div>
      )}
    </div>
  );
}
