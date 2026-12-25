"use client";

import { Fragment, useActionState, useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { Turnstile } from "@/components/turnstile";
import { href, type Lang } from "@/lib/i18n-paths";
import { securityCheckAction, type SecurityCheckState, type ShownCheck } from "@/lib/security-actions";
import {
  answer, exactLine, EXAMPLES, fill, fixesOf, FRONT, joined, LOCK_STATES, lockOf, LOCKS, REPORT, SAMPLE_HOST, stateOf, type LockState,
} from "@/lib/security-page";

const INITIAL: SecurityCheckState = { status: "idle" };
const RECENT_KEY = "futels-security-recent";
const STEP = 640; // while checking, how long the torch stays on one lock
const LAST = LOCKS.length + 1; // every lock shown, and a moment to look at the last one

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function readRecent(): string[] {
  try {
    const list = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === "string").slice(0, 5) : [];
  } catch {
    return [];
  }
}

// The sizes are those on the shutter; the small photos in the report use the same files.
const files = (name: string) => ({
  sizes: "(max-width: 699px) 29vw, 200px", srcSet: `/media/security/${name}-s.webp 200w, /media/security/${name}.webp 400w`, src: `/media/security/${name}.webp`,
});
const lockPhoto = (group: ShownCheck["group"], state: LockState) => `lock-${LOCKS.findIndex((l) => l.group === group) + 1}-${state}`;

/** A picture of a lock, or of what it hangs from (made by brand/security-shutter). */
function Photo({ name, className }: { name: string; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- small static files, already in two sizes
  return <img {...files(name)} alt="" width={400} height={600} decoding="async" className={className} />;
}

function StateIcon({ state }: { state: LockState }) {
  const d = { shut: "M6.5 10.4l2.4 2.4 4.7-5.1", loose: "M10 6v4.7M10 13.8h.01", open: "M7.3 7.3l5.4 5.4M12.7 7.3l-5.4 5.4" }[state];
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="10" cy="10" r="8.3" /><path d={d} />
    </svg>
  );
}

/** The fixture and one lock on it, in the state that was found. */
function Hanging({ name }: { name: string }) {
  return <><Photo name="hasp" /><Photo name={name} className="sfs-body" /><Photo name="ring" /></>;
}

/** One thing to fix: what it is, what can go wrong, how to fix it. The first one of every lock shows that lock. */
function Fix({ check, lang, first, copied, onCopy }: { check: ShownCheck; lang: Lang; first: boolean; copied: boolean; onCopy: (id: string, text: string) => void }) {
  const state = stateOf(check.status);
  const parts = check.fix ? exactLine(check.fix) : null;
  return (
    <li id={`fix-${check.id}`}>
      <div>
        {first && <span className="sfs-shot" aria-hidden="true"><Hanging name={lockPhoto(check.group, state)} /></span>}
        <h3>{check.title}</h3>
        <p className={`sfs-tag is-${state}`}>
          <span><StateIcon state={state} />{LOCK_STATES[state][lang]}</span> {LOCKS.find((l) => l.group === check.group)!.name[lang]}
        </p>
        <p>{check.detail}</p>
        {check.fix && <p className="sfs-how"><b>{REPORT.how[lang]}</b> {parts ? <>{parts[0]}<code>{parts[1].split(" ").map((word, i) => <Fragment key={i}>{i > 0 && " "}<span>{word}</span></Fragment>)}</code>{parts[2]}</> : check.fix}</p>}
        {parts && (
          <button type="button" className="sfs-copy" onClick={() => onCopy(check.id, parts[1])}>
            <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d={copied ? "M5 10.5l3.2 3.2L15 7" : "M7.5 7.5h8v8h-8zM12.5 7.5v-3h-8v8h3"} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
            {(copied ? REPORT.copied : REPORT.copyLine)[lang]}
          </button>
        )}
      </div>
    </li>
  );
}

/** Everything else, folded away. */
function Folded({ id, title, checks, lang, open }: { id: string; title: string; checks: ShownCheck[]; lang: Lang; open?: boolean }) {
  if (!checks.length) return null;
  return (
    <details id={id} className="sfs-folded" open={open}>
      <summary>
        <span>{title} <small>{checks.length.toLocaleString(lang === "bn" ? "bn-BD" : "en-GB")}</small></span>
        <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M5 7.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </summary>
      <ul>
        {checks.map((c) => (
          <li key={c.id}>
            <b>{c.title}</b> {c.detail}
            {c.fix && c.status !== "pass" && <> <span>{REPORT.how[lang]} {c.fix}</span></>}
          </li>
        ))}
      </ul>
    </details>
  );
}

/**
 * The free check, as a shop front at night: the address plate is the form, five padlocks stand for the five parts of
 * the check, and a torch goes from lock to lock while the real check runs. The report comes right below it.
 */
export function ShopFront({ lang, sample }: { lang: Lang; sample: ShownCheck[] }) {
  // Without JavaScript the form posts itself, and the page comes back with `posted`. With it, `submit` sends the check.
  const [posted, action] = useActionState(securityCheckAction, INITIAL);
  const [live, setLive] = useState<SecurityCheckState | null>(null);
  const state = live ?? posted;
  const [pending, startTransition] = useTransition();
  const [held, setHeld] = useState(false); // <Turnstile /> keeps the form for a moment, until its check for robots is done
  const [ticking, setTicking] = useState(false); // now and then it shows a box to tick first
  const [seen, setSeen] = useState({ at: state.status === "done" ? state.at : 0, count: LAST }); // locks of the newest result already shown
  const [step, setStep] = useState(0);
  const [asked, setAsked] = useState(""); // the address being checked
  const [recent, setRecent] = useState<string[]>([]);
  const [copied, setCopied] = useState("");
  const front = useRef<HTMLElement>(null);
  const torch = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const copiedFor = useRef<ReturnType<typeof setTimeout>>(undefined);

  const say = (text: Record<Lang, string>, words: Record<string, string> = {}) => joined(fill(text[lang], words));
  const number = (n: number) => n.toLocaleString(lang === "bn" ? "bn-BD" : "en-GB");

  const busy = pending || held;
  const result = state.status === "done" ? state : null;
  const shown = !result || busy ? 0 : seen.at === result.at ? seen.count : 0;
  const phase = held && ticking ? "waiting" : busy ? "checking" : !result ? "idle" : shown < LAST ? "showing" : "done";
  const under = phase === "checking" ? step % LOCKS.length : phase === "showing" ? Math.min(shown, LOCKS.length - 1) : -1;
  const done = phase === "done" ? result : null;
  const working = phase === "checking" || phase === "showing";

  /** Moves the light to a lock, to a point (from the top left corner of the shop front), or back to where it rests. */
  const aim = (to: number | [number, number] | null, ms: number) => {
    const box = front.current;
    const light = torch.current;
    if (!box || !light) return;
    let point = to;
    if (typeof point === "number") {
      const lock = box.querySelectorAll(".sfs-lock")[point]?.getBoundingClientRect();
      const { left, top } = box.getBoundingClientRect();
      point = lock ? [lock.left - left + lock.width / 2, lock.top - top + lock.height * 0.56] : null;
    }
    const opening = light.getAnimations().find((a) => !(a instanceof CSSTransition));
    if (opening) { // go on from where it is now
      Object.assign(light.style, { transitionDuration: "0ms", transform: getComputedStyle(light).transform });
      opening.cancel();
      void light.offsetWidth;
    }
    light.style.transitionDuration = `${ms}ms`;
    light.style.transform = point ? `translate3d(${Math.round(point[0] - light.offsetLeft)}px, ${Math.round(point[1] - light.offsetTop)}px, 0)` : "";
  };

  const run = (site: string) => {
    if (!input.current || !form.current) return;
    input.current.value = site;
    form.current.requestSubmit();
  };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    if (pending || phase === "showing") return e.preventDefault();
    const data = new FormData(e.currentTarget);
    const url = String(data.get("url"));
    setStep(0);
    setAsked(url.trim().replace(/^https?:\/\//i, "").replace(/\/.*$/, ""));
    setHeld(e.defaultPrevented);
    if (e.defaultPrevented) return; // it sends the form again by itself
    e.preventDefault();
    startTransition(async () => {
      const next = await securityCheckAction(INITIAL, data).catch((): SecurityCheckState => ({ status: "error", message: say(FRONT.offline), url, at: Date.now() }));
      startTransition(() => setLive(next));
    });
  };

  // Recent checks (this browser only), and ?url=… opens with that site checked (the alert emails link here).
  // By now <PrivateAddress /> has moved that address out of the address bar.
  useEffect(() => {
    const site = window.futelsSite ?? new URLSearchParams(window.location.search).get("url");
    const id = requestAnimationFrame(() => {
      delete window.futelsSite;
      setRecent(readRecent());
      if (site) run(site.slice(0, 300));
    });
    return () => cancelAnimationFrame(id);
  }, []);

  // The opening move, once the picture is there: one look along the locks. After that the light follows the mouse.
  useEffect(() => {
    const box = front.current;
    const light = torch.current;
    const picture = box?.querySelector<HTMLImageElement>(".sfs-shutter img");
    if (!box || !light || !picture || still()) return;
    let gone = false;
    let opening: Animation | undefined;
    const at = (i: number) => {
      const lock = box.querySelectorAll<HTMLElement>(".sfs-lock")[i];
      return `translate3d(${lock.getBoundingClientRect().left - box.getBoundingClientRect().left + lock.offsetWidth / 2 - light.offsetLeft}px, 0, 0)`;
    };
    picture.decode().catch(() => {}).then(() => {
      if (gone || box.dataset.phase !== "idle") return;
      opening = light.animate(
        [{ transform: "none", easing: "ease-in-out" }, { transform: at(0), offset: 0.26, easing: "ease-in-out" }, { transform: at(LOCKS.length - 1), offset: 0.74, easing: "ease-in-out" }, { transform: "none" }],
        { duration: 3600, delay: 250 },
      );
    });

    let frame = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (box.dataset.phase === "checking" || box.dataset.phase === "showing") return; // it is busy with the locks
        const { left, top } = box.getBoundingClientRect();
        aim([e.clientX - left, e.clientY - top], 420);
      });
    };
    const rest = () => { if (box.dataset.phase !== "checking" && box.dataset.phase !== "showing") aim(null, 1100); };
    box.addEventListener("pointermove", move);
    box.addEventListener("pointerleave", rest);
    window.addEventListener("resize", rest);
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      opening?.cancel();
      box.removeEventListener("pointermove", move);
      box.removeEventListener("pointerleave", rest);
      window.removeEventListener("resize", rest);
    };
  }, []);

  // While the check runs, the torch goes from lock to lock.
  const checking = phase === "checking";
  useEffect(() => {
    if (!checking) return;
    const id = setInterval(() => setStep((s) => s + 1), STEP);
    return () => clearInterval(id);
  }, [checking]);

  // The answer is in: show it lock by lock, then answer the question in the heading.
  useEffect(() => {
    if (state.status !== "done") return;
    const { at, host } = state;
    // A clean result opens the list of what holds, but on a phone that makes a very long page: there it stays folded.
    if (window.matchMedia("(max-width: 699px)").matches) document.getElementById("holds")?.removeAttribute("open");
    for (const { group } of LOCKS) { // the pictures are ready before they are shown
      const { srcSet, ...picture } = files(lockPhoto(group, lockOf(state.checks, group).state));
      Object.assign(new Image(), { srcset: srcSet, ...picture });
    }
    const timers = still() ? [setTimeout(() => setSeen({ at, count: LAST }), 0)]
      : Array.from({ length: LAST }, (_, i) => setTimeout(() => setSeen({ at, count: i + 1 }), 420 * (i + 1)));
    try {
      const list = [host, ...readRecent().filter((h) => h !== host)].slice(0, 5);
      localStorage.setItem(RECENT_KEY, JSON.stringify(list));
      timers.push(setTimeout(() => setRecent(list), 0));
    } catch {
      // private mode: no history, that's fine
    }
    return () => timers.forEach(clearTimeout);
  }, [state]);

  useEffect(() => { if (!still()) aim(under >= 0 ? under : null, under >= 0 ? 300 : 900); }, [under]);
  useEffect(() => {
    if (!done) return;
    const first = LOCKS.findIndex((l) => lockOf(done.checks, l.group).state !== "shut");
    if (!still()) aim(first >= 0 ? first : null, 900);
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "nearest", behavior: still() ? "auto" : "smooth" });
  }, [done]);

  const copy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text.replace(/\u2060/g, "")); // without what joined() put in
      setCopied(id);
      clearTimeout(copiedFor.current);
      copiedFor.current = setTimeout(() => setCopied(""), 2200);
    } catch {}
  };

  const checks = (result?.checks ?? sample).map((c) => ({ ...c, title: joined(c.title), detail: joined(c.detail), fix: c.fix && joined(c.fix) }));
  const fixes = fixesOf(checks);
  const holds = checks.filter((c) => c.status === "pass");
  const notes = checks.filter((c) => c.status === "info");
  const headline = done ? answer(done.checks, lang) : null;
  const before = recent.filter((host) => host !== result?.host);
  const ask = `${href(lang, "/contact")}?topic=security${result ? `&site=${encodeURIComponent(result.host)}` : ""}`;

  const refused = done && done.httpStatus >= 400 ? say(FRONT.refused, { status: String(done.httpStatus) }) : "";
  const link = () => `${window.location.origin}${window.location.pathname}?url=${encodeURIComponent(result?.host ?? "")}`;
  const copyReport = () => {
    if (!result) return;
    const lines = [
      `Futels Security: ${say(FRONT.score, { host: result.host, score: number(result.score) })} ${say(FRONT.grade, { grade: result.grade })}${lang === "bn" ? "।" : "."} ${say(FRONT.when, { when: result.when })}`,
      ...(refused ? [refused] : []),
      ...(fixes.length ? ["", say(REPORT.title), ...fixes.map((c, i) => `${number(i + 1)}. ${c.title}${c.fix ? `\n   ${say(REPORT.how)} ${c.fix}` : ""}`)] : []),
      "", say(REPORT.holds), ...holds.map((c) => `- ${c.title}`),
      ...(notes.length ? ["", say(REPORT.notes), ...notes.map((c) => `- ${c.title}`)] : []),
      "", link(),
    ];
    copy("report", lines.join("\n"));
  };
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: `Futels Security: ${result?.host}`, url: link() });
      else await copy("link", link());
    } catch {}
  };

  return (
    <>
      <section ref={front} className="sfs-front" data-phase={phase} aria-labelledby="sfs-title">
        <picture className="sfs-shutter">
          <source media="(max-width: 699px)" srcSet="/media/security/shutter-tall.webp" />
          <img src="/media/security/shutter-wide.webp" alt="" width={2400} height={1400} fetchPriority="high" />
        </picture>

        <div className="sfs-words">
          <p className="sfs-brand">
            {/* eslint-disable-next-line @next/next/no-img-element -- a small static SVG */}
            <img src="/icons/products/futels-security.svg" alt="" width={34} height={34} />
            Futels Security
          </p>
          <h1 id="sfs-title" ref={heading} tabIndex={-1}>
            {headline ? <><span>{headline[0]}</span> <span>{headline[1]}</span></> : say(FRONT.question)}
          </h1>
          {done ? (
            <div className="sfs-result">
              <p className={`sfs-grade is-${done.grade}`} role="img" aria-label={say(FRONT.grade, { grade: done.grade })}>{done.grade}</p>
              <p>
                {say(FRONT.score, { host: done.host, score: number(done.score) })}
                <small>{say(FRONT.when, { when: done.when })}</small>
              </p>
              <a href="#report">{say(fixes.length ? FRONT.seeFixes : FRONT.seeReport)}</a>
            </div>
          ) : <p className="sfs-intro">{say(FRONT.intro)}</p>}
        </div>

        <form ref={form} className="sfs-form" action={action} onSubmit={submit}>
          <input type="hidden" name="lang" value={lang} />
          <input type="text" name="website" className="signup-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" />
          <div className="sfs-plate">
            <label htmlFor="sec-url">{say(FRONT.address)}</label>
            <input
              ref={input} id="sec-url" name="url" type="text" inputMode="url" autoComplete="url" required maxLength={300} placeholder={SAMPLE_HOST}
              defaultValue={state.status === "idle" ? "" : state.url} spellCheck={false} autoCapitalize="off"
            />
          </div>
          <button type="submit" className="pill pill-dark pill-lg" aria-disabled={working || undefined}>{say(working ? FRONT.checking : FRONT.check)}</button>
          <Turnstile appearance="interaction-only" size="flexible" theme="light" onBox={setTicking} />
        </form>

        <div className="sfs-under">
          {working || phase === "waiting" ? (
            <p role="status">{phase === "waiting" ? say(FRONT.tick) : say(FRONT.wait, { host: asked })}</p>
          ) : state.status === "error" ? (
            <p role="alert">{state.message}</p>
          ) : refused ? (
            <p className="sfs-refused">{refused}</p>
          ) : (
            <p>
              {say(before.length ? FRONT.recent : FRONT.examples)}
              {(before.length ? before.slice(0, 3) : EXAMPLES).map((site) => <button key={site} type="button" onClick={() => run(site)}>{site}</button>)}
            </p>
          )}
        </div>

        <ul className="sfs-locks">
          {LOCKS.map((lock, i) => {
            const now = result && i < shown ? lockOf(result.checks, lock.group) : null;
            const lockState = now?.state ?? "shut";
            const place = fixes.find((c) => c.group === lock.group)?.id ?? (holds.some((c) => c.group === lock.group) ? "holds" : "notes");
            const label = (
              <>
                <b>{lock.name[lang]}</b>
                {!now ? <span>{lock.hint[lang]}</span> : now.nothing ? <span>{say(FRONT.nothing)}</span> : (
                  <span className={`sfs-found is-${lockState}`}><StateIcon state={lockState} />{LOCK_STATES[lockState][lang]}{now.toFix > 0 && <small>{say(FRONT.toFix, { n: number(now.toFix) })}</small>}</span>
                )}
              </>
            );
            return (
              <li key={lock.group} data-tug={under === i || undefined}>
                <span className="sfs-lock" aria-hidden="true">
                  <Hanging name={`lock-${i + 1}-${lockState}`} />
                </span>
                {done ? <a href={now?.toFix ? `#fix-${place}` : `#${place}`} onClick={() => document.getElementById(place)?.setAttribute("open", "")}>{label}</a> : <p>{label}</p>}
              </li>
            );
          })}
        </ul>
        <div className="sfs-night" aria-hidden="true"><div ref={torch} /></div>
      </section>

      <section id="report" className="sfs-report" aria-labelledby="sfs-report-title" aria-busy={busy || undefined}>
        <div className="wrap sfs-sheet">
          <div className="sfs-sheet-head">
            <h2 id="sfs-report-title">{say(!result ? REPORT.sampleTitle : fixes.length ? REPORT.title : REPORT.cleanTitle)}</h2>
            {(!result || !fixes.length) && <p>{say(result ? REPORT.cleanText : REPORT.sampleText)}</p>}
          </div>
          <div className="sfs-sheet-list">
            {!result && <p className="sfs-sample">{say(REPORT.sample, { host: SAMPLE_HOST })}</p>}
            {fixes.length > 0 && (
              <ol className="sfs-fixes">
                {fixes.map((c, i) => <Fix key={c.id} check={c} lang={lang} first={fixes.findIndex((f) => f.group === c.group) === i} copied={copied === c.id} onCopy={copy} />)}
              </ol>
            )}
            <Folded id="holds" title={say(REPORT.holds)} checks={holds} lang={lang} open={!fixes.length} />
            <Folded id="notes" title={say(REPORT.notes)} checks={notes} lang={lang} />
          </div>
          <div className="sfs-sheet-do">
            {result && (
              <>
                {fixes.length > 0 && <p>{say(REPORT.text)}</p>}
                {fixes.length ? <a className="pill pill-dark pill-lg" href={ask}>{say(REPORT.ask)}</a> : <a className="pill pill-dark pill-lg" href="#plans">{say(REPORT.cleanAsk)}</a>}
                <p>
                  <button type="button" onClick={copyReport}>{say(copied === "report" ? REPORT.copied : REPORT.copy)}</button>
                  <button type="button" onClick={share}>{say(copied === "link" ? REPORT.copied : REPORT.share)}</button>
                </p>
              </>
            )}
            <p className="sfs-honest">{say(REPORT.honest)}</p>
          </div>
        </div>
      </section>
      <p className="sfs-hidden" role="status">{copied && say(REPORT.copied)}</p>
    </>
  );
}
