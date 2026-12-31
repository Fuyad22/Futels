"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import type { Lang } from "@/lib/i18n-paths";
import { amount, daysOf, dueOf, goodsOf, LEDGERS, ledgers, leftOf, LOW_STOCK, nameOf, payOf, sum, type Ledger } from "@/lib/ledgers";

type Words = Record<Lang, string>;
type Shape = "wide" | "tall";
type Column = [key: string, from: number, to: number, side: string];

const TABS: Record<Ledger, Words> = {
  sales: { bn: "বিক্রি", en: "Sales" },
  stock: { bn: "স্টক", en: "Stock" },
  staff: { bn: "হাজিরা", en: "Attendance" },
};
const TITLE: Record<Ledger, Words> = {
  sales: { bn: "বিক্রি আর বাকি", en: "Sales and dues" },
  stock: { bn: "মালের স্টক", en: "Stock" },
  staff: { bn: "হাজিরা আর বেতন", en: "Attendance and pay" },
};
const DATE: Record<Ledger, Words> = {
  sales: { bn: "১০ ডিসেম্বর", en: "10 Dec" },
  stock: { bn: "১০ ডিসেম্বর", en: "10 Dec" },
  staff: { bn: "৫–১০ ডিসেম্বর", en: "5–10 Dec" },
};
const ACTION: Record<Ledger, Words> = {
  sales: { bn: "নতুন বিল", en: "New bill" },
  stock: { bn: "মাল এলো", en: "Goods in" },
  staff: { bn: "হাজিরা দিন", en: "Mark today" },
};
const CHANGE: Record<Ledger, Words> = {
  sales: { bn: "যোগ-বিয়োগ আর বাকির হিসাব নিজে থেকেই হয়। কাটাকাটি নেই।", en: "Totals and dues add themselves up. Nothing to cross out." },
  stock: { bn: "প্রতিটা বিক্রি স্টক থেকে নিজে থেকেই বাদ যায়, আর মাল ফুরানোর আগেই জানায়।", en: "Every sale comes off the stock, and you know before something runs out." },
  staff: { bn: "কে এলো শুধু সেটা দিন। দিন গোনা আর বেতনের হিসাব নিজে থেকেই হয়।", en: "Just mark who came. The days and the pay are counted for you." },
};
const HEAD: Record<string, Words> = {
  no: { bn: "নং", en: "No." }, name: { bn: "নাম", en: "Name" }, goods: { bn: "মাল", en: "Goods" },
  price: { bn: "দাম", en: "Price" }, paid: { bn: "জমা", en: "Paid" }, due: { bn: "বাকি", en: "Due" },
  before: { bn: "আগে ছিল", en: "Before" }, came: { bn: "এলো", en: "In" }, went: { bn: "গেলো", en: "Out" }, left: { bn: "আছে", en: "Left" },
  rate: { bn: "রোজ", en: "A day" }, days: { bn: "দিন", en: "Days" }, pay: { bn: "পাওনা", en: "Pay" },
  d0: { bn: "শ", en: "Sa" }, d1: { bn: "র", en: "Su" }, d2: { bn: "সো", en: "Mo" }, d3: { bn: "ম", en: "Tu" }, d4: { bn: "বু", en: "We" }, d5: { bn: "বৃ", en: "Th" },
};
const W = {
  paper: { bn: "খাতা", en: "Paper" },
  soft: { bn: "সফটওয়্যার", en: "Software" },
  clear: { bn: "পরিশোধ", en: "Paid" },
  total: { bn: "মোট", en: "Total" },
  low: { bn: "কমে এসেছে:", en: "Running low:" },
  added: { bn: "সব হিসাব নিজে থেকেই মিলে গেছে", en: "All of it added up automatically" },
  choose: { bn: "কোন খাতা দেখবেন", en: "Which ledger to look at" },
  slide: { bn: "খাতা আর সফটওয়্যারের মাঝের দাগ", en: "Line between the paper and the software" },
  share: { bn: "{n}% খাতা", en: "{n}% paper" },
  sample: { bn: "নমুনা হিসাব, নামগুলো বানানো। দাগটা টেনে মিলিয়ে দেখুন।", en: "A sample with made-up names. Drag the line to compare." },
  picture: {
    bn: "একটা দোকানের টেবিল। বাঁ পাশে হাতে লেখা লাল খাতা, ডান পাশে একই হিসাব ট্যাবলেটের সফটওয়্যারে।",
    en: "A shop’s desk. On the left a red ledger written by hand, on the right the same accounts as software on a tablet.",
  },
} satisfies Record<string, Words>;

const { lines } = ledgers;
const pc = (n: number) => `${+(n * 100).toFixed(3)}%`;
const across = (from: number, to: number): CSSProperties => ({ left: pc(from), width: pc(to - from) });
const down = (from: number, to: number): CSSProperties => ({ top: pc(from), height: pc(to - from) });

const Tick = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.2 8.6l3 3 6.6-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

/** What one row of a ledger shows as software, by column. */
function rowCells(ledger: Ledger, i: number, lang: Lang): Record<string, ReactNode> {
  const n = (v: number) => amount(v, lang);
  if (ledger === "sales") {
    const row = ledgers.sales.rows[i];
    const due = dueOf(row);
    return {
      no: n(i + 1), name: nameOf(row, lang), goods: goodsOf(row, lang), price: n(row.price), paid: n(row.paid),
      due: due > 0 ? <b className="fdv-due">{n(due)}</b> : <span className="fdv-clear"><Tick />{W.clear[lang]}</span>,
    };
  }
  if (ledger === "stock") {
    const row = ledgers.stock.rows[i];
    const left = leftOf(row);
    return {
      no: n(i + 1), name: nameOf(row, lang), before: n(row.before), came: row.came ? `+${n(row.came)}` : "–", went: `−${n(row.went)}`,
      left: <b className={left <= LOW_STOCK ? "fdv-low" : undefined}>{n(left)}</b>,
    };
  }
  const row = ledgers.staff.rows[i];
  const days = Object.fromEntries([...row.days].map((d, day) => [`d${day}`, d === "1" ? <span key={day} className="fdv-here"><Tick /></span> : <span key={day} className="fdv-away" />]));
  return { no: n(i + 1), name: nameOf(row, lang), rate: n(row.rate), days: n(daysOf(row)), pay: <b>{n(payOf(row))}</b>, ...days };
}

function totals(ledger: Ledger, lang: Lang): Record<string, ReactNode> {
  const n = (v: number) => amount(v, lang);
  if (ledger === "sales") {
    const { rows } = ledgers.sales;
    return { name: W.total[lang], price: n(sum(rows, (r) => r.price)), paid: n(sum(rows, (r) => r.paid)), due: <b>{n(sum(rows, dueOf))}</b> };
  }
  if (ledger === "staff") return { name: W.total[lang], pay: <b>{n(sum(ledgers.staff.rows, payOf))}</b> };
  return {};
}

/** The software on the tablet: the same rows, in the same places, as the page of the ledger. */
function Screen({ ledger, shape, lang }: { ledger: Ledger; shape: Shape; lang: Lang }) {
  const columns = ledgers[ledger][shape] as Column[];
  const start = columns.find(([key]) => key === "name")![1];
  const end = columns[columns.length - 1][2];
  const foot = totals(ledger, lang);
  const low = ledgers.stock.rows.filter((r) => leftOf(r) <= LOW_STOCK).map((r) => nameOf(r, lang)).join(", ");
  const cells = (values: Record<string, ReactNode>) => columns.map(([key, from, to, side]) => key in values && (
    <span key={key} className="fdv-cell" data-side={side} style={across(from, to)}>{values[key]}</span>
  ));
  return (
    <div className={`fdv-app fdv-${shape}`} data-ledger={ledger}>
      <div key={ledger} className="fdv-grid">
        <div className="fdv-bar" style={down(0, lines.head[0])}>
          <span className="fdv-cell fdv-title" style={across(start, 0.7)}>{TITLE[ledger][lang]}</span>
          <span className="fdv-cell fdv-date" data-side="right" style={shape === "wide" ? across(0.53, 0.768) : across(0.5, end)}>{DATE[ledger][lang]}</span>
          {shape === "wide" && <span className="fdv-cell" data-side="right" style={across(0.76, end)}><span className="fdv-action">{ACTION[ledger][lang]}</span></span>}
        </div>
        <div className="fdv-row fdv-heads" style={down(lines.head[0], lines.head[1])}>{cells(Object.fromEntries(columns.map(([key]) => [key, HEAD[key][lang]])))}</div>
        {ledgers[ledger].rows.map((row, i) => (
          <div key={row.name[1]} className="fdv-row" style={down(lines.first + i * lines.step, lines.first + (i + 1) * lines.step)}>{cells(rowCells(ledger, i, lang))}</div>
        ))}
        <div className="fdv-row fdv-foot" style={down(lines.foot[0], lines.foot[1])}>
          {ledger === "stock" ? <span className="fdv-cell" style={across(start, end)}>{W.low[lang]}&nbsp;<b>{low}</b></span> : cells(foot)}
        </div>
        <div className="fdv-row fdv-status" style={down(lines.foot[1], 1)}><span className="fdv-cell" data-side="right" style={across(start, end)}><Tick />{W.added[lang]}</span></div>
      </div>
    </div>
  );
}

// The pictures come from brand/developer-desk, each in two sizes. The desk is wide on computers and tall on phones.
const SIZES = { wide: [1600, 2400], tall: [720, 1080] };
const PAGE = { wide: 0.50625, tall: 0.8 }; // how much of the desk's width one page picture covers

const sources = (name: string, shape: Shape, part: number) => {
  const shown = (vw: number) => `${Math.round(vw * part)}vw`;
  return {
    srcSet: SIZES[shape].map((w) => `/media/developer/${shape}-${name}-${w}.webp ${Math.round(w * part)}w`).join(", "),
    sizes: shape === "wide" ? `(max-width: 960px) ${shown(176)}, ${shown(100)}` : shown(100),
  };
};

function Shot({ name, page = false, ...img }: { name: string; page?: boolean } & React.ComponentProps<"img">) {
  return (
    <picture>
      <source media="(max-width: 699px)" {...sources(name, "tall", page ? PAGE.tall : 1)} />
      <img src={`/media/developer/wide-${name}-1600.webp`} {...sources(name, "wide", page ? PAGE.wide : 1)} alt="" draggable={false} decoding="async" {...img} />
    </picture>
  );
}

/**
 * A shop's desk seen from above. Left of the line lies a ledger written by hand; right of it, in the same place and
 * with the same rows, a tablet runs it as software. The line can be dragged anywhere on the picture, or moved with the
 * arrow keys. It opens by itself once: all paper at first, then half and half.
 */
export function LedgerDesk({ lang }: { lang: Lang }) {
  const [ledger, setLedger] = useState<Ledger>("sales");
  const [all, setAll] = useState(false); // the other two pages are fetched once the site is quiet
  const stage = useRef<HTMLDivElement>(null);
  const range = useRef<HTMLInputElement>(null);
  const drag = useRef<{ id: number; x: number; live: boolean } | null>(null);

  useEffect(() => {
    if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return; // then only when they are picked
    const fetchRest = () => setAll(true);
    const idle = () => ("requestIdleCallback" in window ? window.requestIdleCallback(fetchRest, { timeout: 4000 }) : setTimeout(fetchRest, 1500));
    if (document.readyState === "complete") idle();
    else window.addEventListener("load", idle, { once: true });
    return () => window.removeEventListener("load", idle);
  }, []);

  // The opening move starts when the picture is there to be seen. On a very slow page it has begun by itself by then (CSS).
  useEffect(() => {
    const box = stage.current;
    let gone = false;
    box?.querySelector<HTMLImageElement>(".fdv-paper img")?.decode().catch(() => {}).then(() => {
      const opening = box.getAnimations()[0];
      if (!gone && opening && Number(opening.currentTime) < 3800) box.dataset.ready = "";
    });
    return () => { gone = true; };
  }, []);

  const place = (at: number, glide: boolean) => {
    const box = stage.current;
    if (!box) return;
    const n = Math.min(100, Math.max(0, at));
    box.dataset.used = ""; // the opening move is over
    box.toggleAttribute("data-glide", glide);
    box.style.setProperty("--at", `${n.toFixed(2)}%`);
    if (range.current) {
      range.current.value = String(Math.round(n));
      range.current.setAttribute("aria-valuetext", W.share[lang].replace("{n}", amount(Math.round(n), lang)));
    }
  };
  const under = (e: PointerEvent) => {
    const box = stage.current!.getBoundingClientRect();
    return ((e.clientX - box.left) / box.width) * 100;
  };
  const press = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button) return;
    // A finger may be about to scroll the page: wait until it moves sideways.
    drag.current = { id: e.pointerId, x: e.clientX, live: e.pointerType !== "touch" };
    if (!drag.current.live) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    place(under(e), true);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (!d.live) {
      if (Math.abs(e.clientX - d.x) < 6) return;
      d.live = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    place(under(e), false);
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    if (d && !d.live && d.id === e.pointerId) place(under(e), true); // a tap
  };

  return (
    <figure className="fdv-desk" aria-labelledby="fdv-desk-about">
      <div
        ref={stage} className="fdv-stage"
        onPointerDown={press} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; }}
      >
        <div className="fdv-scene" aria-hidden="true">
          <Shot name="tablet" fetchPriority="high" />
          <Screen ledger={ledger} shape="wide" lang={lang} />
          <Screen ledger={ledger} shape="tall" lang={lang} />
        </div>
        <div className="fdv-paper" data-ledger={ledger} aria-hidden="true">
          <div className="fdv-still">
            <div className="fdv-scene">
              <Shot name="sales" fetchPriority="high" />
              {(["stock", "staff"] as const).filter((key) => all || key === ledger).map((key) => (
                <div key={key} className="fdv-sheet" data-on={key === ledger ? "" : undefined}><Shot name={key} page /></div>
              ))}
            </div>
          </div>
        </div>
        <div className="fdv-line" aria-hidden="true"><span /></div>
        <div className="fdv-grip" aria-hidden="true">
          <span>{W.paper[lang]}<svg viewBox="0 0 10 16"><path d="M8 2L2 8l6 6" /></svg></span>
          <span><svg viewBox="0 0 10 16"><path d="M2 2l6 6-6 6" /></svg>{W.soft[lang]}</span>
        </div>
        <input
          ref={range} className="fdv-range" type="range" min={0} max={100} step={5} defaultValue={50}
          aria-label={W.slide[lang]} aria-valuetext={W.share[lang].replace("{n}", amount(50, lang))}
          onChange={(e) => place(Number(e.target.value), true)}
        />
      </div>
      <div className="fdv-tabs" role="group" aria-label={W.choose[lang]}>
        {LEDGERS.map((key) => (
          <button key={key} type="button" aria-pressed={key === ledger} onClick={() => setLedger(key)}>{TABS[key][lang]}</button>
        ))}
      </div>
      <figcaption className="wrap">
        <span id="fdv-desk-about" className="fdv-hidden">{W.picture[lang]}</span>
        <p aria-live="polite">{CHANGE[ledger][lang]}</p>
        <small>{W.sample[lang]}</small>
      </figcaption>
    </figure>
  );
}
