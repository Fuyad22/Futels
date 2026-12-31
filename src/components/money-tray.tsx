"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent } from "react";
import type { Lang } from "@/lib/i18n-paths";
import { nearest, toNumber } from "@/lib/money";
import { FIELDS, numbers, placesOf, READ, startValues, TAB_NAMES, TABS, TIPS, type Field, type Place, type Tab, type Values } from "@/lib/money-tray";

// The coin tray on /finance: a hundred coins, one for every taka in ৳100, and three calculators that turn them
// over. Everything is worked out in the browser; nothing typed here is sent anywhere. The coins are pictures
// (brand/finance-coins) placed and animated by marketing-finance.css: this file only says which metal each place
// shows, which one it showed before, and how long it waits. So the tray is complete without any script.

const HASH_EVENT = "futels-tray-tab";

// The open tab lives in the address (#profit, #loan, #savings), so a link can open the right one.
const subscribeHash = (onChange: () => void) => {
  window.addEventListener("hashchange", onChange);
  window.addEventListener(HASH_EVENT, onChange);
  return () => {
    window.removeEventListener("hashchange", onChange);
    window.removeEventListener(HASH_EVENT, onChange);
  };
};
const tabOf = (hash: string): Tab => TABS.find((tab) => `#${tab}` === hash) ?? "profit";

type Coin = { metal: Place; was?: Place; turn: 0 | 1 | 2; wait: number };
/** Before the opening, in it, and once the visitor has started. The server's page has none of these: there, CSS plays the opening by itself if the scripts never come. */
type Play = "wait" | "go" | "still";
const never = () => () => {};

/** The first look: a hundred gold coins, and then the costs take theirs. */
function opening(places: Place[]): Coin[] {
  let n = 0;
  return places.map((metal) => (metal === "gold" ? { metal, turn: 0, wait: 0 } : { metal, was: "gold", turn: 0, wait: n++ * 9 }));
}

/** Turns over the coins that change, one after the other. The rest lie still. */
function turnOver(coins: Coin[], places: Place[]): Coin[] {
  const changing = places.filter((metal, i) => metal !== coins[i].metal).length;
  const apart = Math.min(500, changing * 14) / Math.max(changing, 1);
  let n = 0;
  return coins.map((coin, i) => (coin.metal === places[i] ? coin : { metal: places[i], was: coin.metal, turn: coin.turn === 1 ? 2 : 1, wait: Math.round(n++ * apart) }));
}

/** A line whose number counts to its new value. It writes the text itself, so React doesn't draw again for every step. */
function Counting({ text, n, num, play }: { text: string; n: number; num: (n: number) => string; play: Play }) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(n);
  useLayoutEffect(() => { // before the screen is drawn, or the finished number shows for a moment
    const el = ref.current;
    if (!el) return;
    const write = (v: number) => {
      shown.current = v;
      el.textContent = text.replace("{n}", num(v));
    };
    const from = shown.current;
    if (from === n || play === "wait" || !text.includes("{n}") || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return write(n);
    const [after, ms] = play === "go" ? [860, 800] : [0, 420]; // in the opening it goes down as the coins turn
    write(from);
    let frame = 0;
    const start = performance.now() + after;
    const step = (now: number) => {
      const p = Math.min(Math.max(now - start, 0) / ms, 1);
      write(from + (n - from) * (play === "go" ? p : 1 - (1 - p) ** 3));
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [text, n, num, play]);
  return <span ref={ref} className="ffn-live" aria-hidden="true">{text.replace("{n}", num(n))}</span>;
}

/** A number to type, with a slider for its bottom line. */
function Box({ field, lang, text, onText }: { field: Field; lang: Lang; text: string; onText: (text: string) => void }) {
  const id = useId();
  const { exact } = numbers(lang);
  const n = Math.min(toNumber(text), field.most);
  const at = nearest(field.stops, n);
  const last = field.stops.length - 1;
  const unit = field.after?.[lang];
  return (
    <div className="ffn-box">
      <label htmlFor={id}>{field.label[lang]}</label>
      <span className="ffn-number" data-long={text.length > 8 || undefined} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.querySelector("input")?.focus(); }}>
        {field.before && <i aria-hidden="true">{field.before}</i>}
        <input
          id={id} type="text" inputMode="decimal" autoComplete="off" value={text} aria-describedby={unit ? `${id}-unit` : undefined}
          onChange={(e) => onText(e.target.value.slice(0, 14))} onFocus={(e) => e.target.select()} onBlur={() => onText(exact(n))}
          onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
        />
        {unit && <i id={`${id}-unit`}>{unit}</i>}
      </span>
      <input
        type="range" min={0} max={last} value={at} onChange={(e) => onText(exact(field.stops[Number(e.target.value)]))}
        aria-label={field.label[lang]} aria-valuetext={`${field.before ?? ""}${exact(n)}${unit ? ` ${unit}` : ""}`} style={{ "--at": at / last } as CSSProperties}
      />
    </div>
  );
}

export function MoneyTray({ lang, plan }: { lang: Lang; plan: { href: string; label: string } }) {
  const bn = lang === "bn";
  const [{ num, exact }] = useState(() => numbers(lang));
  const tab = tabOf(useSyncExternalStore(subscribeHash, () => window.location.hash, () => ""));
  const [texts, setTexts] = useState(() => Object.fromEntries(TABS.map((t) => [t, Object.fromEntries(Object.entries(startValues(t)).map(([key, n]) => [key, exact(n)]))])) as Record<Tab, Record<string, string>>);
  const values: Values = Object.fromEntries(FIELDS[tab].map((f) => [f.key, Math.min(toNumber(texts[tab][f.key]), f.most)]));
  const read = READ[tab](values, lang);
  const places = placesOf(read.groups);

  const [coins, setCoins] = useState(() => opening(places));
  if (places.some((metal, i) => metal !== coins[i].metal)) setCoins(turnOver(coins, places));

  const [opened, setOpened] = useState<Play>("wait");
  const alive = useSyncExternalStore(never, () => true, () => false);
  const play = opened === "wait" && tab !== "profit" ? "still" : opened; // a link to another calculator skips the opening

  const tray = useRef<HTMLDivElement>(null);
  const tabs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});
  const used = useRef(false);
  /** The visitor has started: whatever the opening was still going to do, show the answer now. */
  const start = () => {
    used.current = true;
    setOpened("still");
  };
  const write = (changes: Record<string, string>) => {
    start();
    setTexts((all) => ({ ...all, [tab]: { ...all[tab], ...changes } }));
  };
  const open = (next: Tab, focus = false) => {
    start();
    window.history.replaceState(null, "", `#${next}`);
    window.dispatchEvent(new Event(HASH_EVENT));
    if (focus) tabs.current[next]?.focus();
  };
  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? TABS.length - 1 : 0;
    if (!step) return;
    event.preventDefault();
    open(TABS[(TABS.indexOf(tab) + step) % TABS.length], true);
  };

  // The opening waits until the coins have arrived and most of the tray can be seen.
  useEffect(() => {
    const el = tray.current;
    if (!el || !alive) return; // before that the styles name only the gold coins (marketing-finance.css)
    // One coin of each kind is enough to know the pictures: asking about all hundred took a slow phone a moment.
    const kinds = new Map([...el.querySelectorAll<HTMLElement>("i")].map((coin) => [`${coin.dataset.metal} ${coin.dataset.was}`, coin]));
    const sheets = new Set([...kinds.values()].flatMap((coin) => ["::before", "::after"].map((side) => /url\("(.+?)"\)/.exec(getComputedStyle(coin, side).backgroundImage)?.[1])));
    const arrived = Promise.all([...sheets].map((src) => (src ? Object.assign(new Image(), { src }).decode().catch(() => {}) : null)));
    const seen = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.intersectionRatio >= 0.6 || entry.intersectionRect.height > window.innerHeight / 2)) return;
      seen.disconnect();
      Promise.race([arrived, new Promise((done) => setTimeout(done, 3000))]).then(() => setOpened((now) => (now === "wait" ? "go" : now)));
    }, { threshold: [0.2, 0.4, 0.6] });
    seen.observe(el);
    return () => seen.disconnect();
  }, [alive]);

  // Screen readers hear the answer once it has settled, not every step on the way.
  const main = read.main.replace("{n}", num(read.n));
  const answer = `${main} ${read.small}`;
  const [said, setSaid] = useState("");
  useEffect(() => {
    if (!used.current) return;
    const timer = setTimeout(() => setSaid(answer), 700);
    return () => clearTimeout(timer);
  }, [answer]);

  return (
    <section id="tools" className="ffn-stage" data-play={alive ? play : undefined} aria-label={bn ? "হিসাব করুন" : "Calculators"}>
      {TABS.map((t) => <span key={t} id={t} className="ffn-anchor" aria-hidden="true" />)}
      <div className="wrap">
        <div className="ffn-tabs" role="tablist" aria-label={bn ? "হিসাব" : "Calculators"}>
          {TABS.map((t) => (
            <button
              key={t} ref={(el) => { tabs.current[t] = el; }} type="button" role="tab" id={`ffn-tab-${t}`} aria-selected={tab === t} aria-controls="ffn-panel" tabIndex={tab === t ? 0 : -1}
              onClick={() => open(t)} onKeyDown={onTabKey}
            >
              {TAB_NAMES[t][lang]}
            </button>
          ))}
        </div>

        <div id="ffn-panel" role="tabpanel" aria-labelledby={`ffn-tab-${tab}`}>
          <div ref={tray} className="ffn-tray" aria-hidden="true">
            <picture>
              <source media="(max-width: 699px)" srcSet="/media/finance/tray-tall.webp" width={1300} height={1140} />
              <img
                src="/media/finance/tray-wide-s.webp" srcSet="/media/finance/tray-wide-s.webp 1635w, /media/finance/tray-wide.webp 3270w" sizes="(min-width: 1184px) 1332px, 119vw"
                alt="" width={2180} height={740} fetchPriority="high"
              />
            </picture>
            <div className="ffn-coins">
              {coins.map((coin, i) => (
                <i key={i} data-metal={coin.metal} data-was={coin.was} data-turn={coin.turn} style={{ "--c": Math.floor(i / 5) % 10, "--r": i % 5, "--wait": `${coin.wait}ms` } as CSSProperties} />
              ))}
            </div>
          </div>

          {/* The answer is next to the sliders (on a phone, right above them), so it can be read while they move. */}
          <div className="ffn-desk">
            <div className="ffn-result">
              <ul className="ffn-groups">
                {read.groups.map((group) => (
                  <li key={group.name} data-metal={group.metal} style={{ "--coins": group.coins } as CSSProperties}>
                    <i aria-hidden="true" />
                    <span><b data-long={group.share.length > (bn ? 8 : 7) || undefined}>{group.share}</b> {group.name}</span> <small>{group.amount}</small>
                  </li>
                ))}
              </ul>
              <p className="ffn-answer" style={{ "--n": main.length } as CSSProperties}>
                <b><Counting key={tab} text={read.main} n={play === "wait" ? 100 : read.n} num={num} play={play} /><span className="ffn-last">{main}</span></b> <span className="ffn-small">{read.small}</span>
              </p>
            </div>
            <p className="ffn-hidden" role="status">{said}</p>
            <div className="ffn-inputs">
              <p className="ffn-example">{bn ? "উদাহরণের সংখ্যা।" : "Example numbers."} <span>{bn ? "নিজের হিসাব বসিয়ে দেখুন।" : "Change them to yours."}</span></p>
              <div className="ffn-boxes">
                {FIELDS[tab].map((field) => <Box key={`${tab}-${field.key}`} field={field} lang={lang} text={texts[tab][field.key]} onText={(text) => write({ [field.key]: text })} />)}
              </div>
              <p className="ffn-tip">{TIPS[tab][lang]}</p>
            </div>
            <div className="ffn-after">
              {read.note && <p>{read.note}</p>}
              {read.idea && (
                <p>
                  {read.idea.text}{" "}
                  <button type="button" onClick={() => write(Object.fromEntries(Object.entries(read.idea!.set).map(([key, n]) => [key, exact(n)])))}>{bn ? "বসিয়ে দেখুন" : "Try it"}</button>
                </p>
              )}
              {read.years && (
                <details key={tab} className="ffn-years">
                  <summary>
                    {read.years.title}
                    <svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true"><path d="M5 7.5l5 5 5-5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </summary>
                  <table>
                    <thead><tr>{read.years.head.map((cell) => <th key={cell} scope="col">{cell}</th>)}</tr></thead>
                    <tbody>{read.years.rows.map(([year, ...cells]) => <tr key={year}><th scope="row">{year}</th>{cells.map((cell, i) => <td key={i}>{cell}</td>)}</tr>)}</tbody>
                  </table>
                </details>
              )}
            </div>
          </div>

          <div className="ffn-foot">
            <a className="pill pill-dark pill-lg" href={plan.href}>{plan.label}</a>
            <p className="ffn-private">
              <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="2" fill="currentColor" /><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
              {bn ? "হিসাবটা আপনার ফোন বা কম্পিউটারেই হয়, যা লেখেন তা কোথাও পাঠানো বা রাখা হয় না। এটা চটজলদি একটা হিসাব, আর্থিক পরামর্শ নয়।" : "Worked out on your own phone or computer. Nothing you type is sent or saved. A quick check, not financial advice."}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
