"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import type { LibraryCopy } from "@/lib/library/copy";
import type { BanglaPage, BanglaWork, Book, Found, Paper } from "@/lib/library/types";
import type { Lang } from "@/lib/i18n-paths";

// Futels Library: one search box over four shelves. The page is static; searches go to /api/library/*, which ask
// the open catalogues (lib/library/sources.ts). The shelf and the search are kept in the address (?tab=…&q=…),
// so a search can be shared and the back button works.

type Tab = "books" | "bangla" | "papers" | "school";
type Kind = "all" | "thesis" | "article" | "book" | "report";
const TABS: Tab[] = ["books", "bangla", "papers", "school"];
const KINDS: Kind[] = ["all", "thesis", "article", "book", "report"];

type State = { tab: Tab; q: string; free: boolean; bn: boolean; kind: Kind; bd: boolean };
const START: State = { tab: "books", q: "", free: false, bn: false, kind: "all", bd: false };

function fromAddress(): State {
  const p = new URLSearchParams(window.location.search);
  const tab = p.get("tab") as Tab;
  const kind = p.get("kind") as Kind;
  return {
    tab: TABS.includes(tab) ? tab : "books",
    q: (p.get("q") ?? "").slice(0, 120),
    free: p.get("free") === "1",
    bn: p.get("bn") === "1",
    kind: KINDS.includes(kind) ? kind : "all",
    bd: p.get("bd") === "1",
  };
}

function toAddress(s: State): string {
  const p = new URLSearchParams();
  if (s.tab !== "books") p.set("tab", s.tab);
  if (s.q) p.set("q", s.q);
  if (s.tab === "books" && s.free) p.set("free", "1");
  if (s.tab === "books" && s.bn) p.set("bn", "1");
  if (s.tab === "papers" && s.kind !== "all") p.set("kind", s.kind);
  if (s.tab === "papers" && s.bd) p.set("bd", "1");
  const query = p.toString();
  return window.location.pathname + (query ? `?${query}` : "");
}

function apiUrl(s: State, page: number): string | null {
  if (!s.q || s.tab === "school") return null;
  const p = new URLSearchParams({ q: s.q });
  if (page > 1) p.set("page", String(page));
  if (s.tab === "books") {
    if (s.free) p.set("free", "1");
    if (s.bn) p.set("bn", "1");
    return `/api/library/books?${p}`;
  }
  if (s.tab === "papers") {
    if (s.kind !== "all") p.set("kind", s.kind);
    if (s.bd) p.set("bd", "1");
    return `/api/library/papers?${p}`;
  }
  return `/api/library/bangla?${p}`;
}

type Results = { total: number; items: (Book | BanglaWork | Paper)[]; page: number };
type Reading = { kind: "archive"; ia: string; title: string } | { kind: "bangla"; title: string };

export function Library({ lang, copy }: { lang: Lang; copy: LibraryCopy }) {
  const [state, setState] = useState<State>(START);
  const [typed, setTyped] = useState("");
  const [results, setResults] = useState<Results | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "more" | "failed">("idle");
  const [reading, setReading] = useState<Reading | null>(null);
  const asked = useRef(0);
  const num = new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-GB");

  const load = useCallback(async (s: State, page: number) => {
    const url = apiUrl(s, page);
    const ticket = ++asked.current;
    if (!url) {
      setResults(null);
      setStatus("idle");
      return;
    }
    setStatus(page === 1 ? "loading" : "more");
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(String(res.status));
      const found = (await res.json()) as Found<Book | BanglaWork | Paper>;
      if (ticket !== asked.current) return; // a newer search has started
      setResults((old) => ({ total: found.total, page, items: page === 1 || !old ? found.items : [...old.items, ...found.items] }));
      setStatus("idle");
    } catch {
      if (ticket === asked.current) setStatus("failed");
    }
  }, []);

  // The address is the source of truth: read it on arrival and on back/forward.
  useEffect(() => {
    const arrive = () => {
      const s = fromAddress();
      setState(s);
      setTyped(s.q);
      void load(s, 1);
    };
    arrive();
    window.addEventListener("popstate", arrive);
    return () => window.removeEventListener("popstate", arrive);
  }, [load]);

  const go = (next: Partial<State>) => {
    const s = { ...state, ...next };
    s.q = s.q.replace(/\s+/g, " ").trim().slice(0, 120);
    setState(s);
    setTyped(s.q);
    window.history.pushState(null, "", toAddress(s));
    void load(s, 1);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    go({ q: typed });
  };

  const tab = state.tab;
  const searchable = tab !== "school";
  const moreLeft = results ? results.items.length < Math.min(results.total, 50 * 20) && results.items.length >= results.page * 20 : false;

  return (
    <section className="lib" aria-label={copy.title}>
      <div className="lib-tabs" role="tablist" aria-label={copy.title}>
        {TABS.map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} className={tab === t ? "is-on" : ""}
            onClick={() => go({ tab: t, q: t === "school" ? "" : t === tab ? state.q : typed })}>
            {copy.tabs[t]}
          </button>
        ))}
      </div>

      {searchable && (
        <form className="lib-search" role="search" onSubmit={submit}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>
          <input type="search" value={typed} onChange={(e) => setTyped(e.target.value)} maxLength={120} enterKeyHint="search"
            placeholder={tab === "papers" ? copy.searchPapers : copy.search} aria-label={tab === "papers" ? copy.searchPapers : copy.search} />
          <button type="submit">{copy.go}</button>
        </form>
      )}

      {tab === "books" && (
        <div className="lib-filters">
          <Toggle on={state.free} label={copy.freeOnly} onClick={() => go({ free: !state.free })} />
          <Toggle on={state.bn} label={copy.banglaOnly} onClick={() => go({ bn: !state.bn })} />
        </div>
      )}
      {tab === "papers" && (
        <div className="lib-filters">
          {KINDS.map((k) => <Toggle key={k} on={state.kind === k} label={copy.kinds[k]} onClick={() => go({ kind: k })} />)}
          <span className="lib-filter-gap" />
          <Toggle on={state.bd} label={copy.fromBd} onClick={() => go({ bd: !state.bd })} />
        </div>
      )}

      {tab === "school" && <School copy={copy} />}

      {searchable && !state.q && (
        <div className="lib-start">
          <p>{copy.start[tab as "books" | "bangla" | "papers"]}</p>
          <p className="lib-ideas">
            <span>{copy.try}</span>
            {copy.ideas[tab as "books" | "bangla" | "papers"].map((idea) => (
              <button key={idea} type="button" onClick={() => go({ q: idea })}>{idea}</button>
            ))}
          </p>
        </div>
      )}

      {searchable && state.q && (
        <div className="lib-results" aria-live="polite" aria-busy={status === "loading"}>
          {status === "failed" && (
            <div className="lib-failed">
              <p>{copy.failed}</p>
              <button type="button" onClick={() => load(state, 1)}>{copy.retry}</button>
            </div>
          )}
          {status === "loading" && <p className="lib-count">{copy.loading}</p>}
          {status !== "loading" && status !== "failed" && results && (
            <p className="lib-count">{results.total ? copy.found.replace("{n}", num.format(results.total)) : tab === "books" && /[\u0980-\u09ff]/.test(state.q) ? copy.noneLatin : copy.none}</p>
          )}
          {status !== "loading" && results && (
            <>
              {tab === "books" && (
                <ul className="lib-books">
                  {(results.items as Book[]).map((b) => <BookCard key={b.key} book={b} copy={copy} lang={lang} onRead={setReading} />)}
                </ul>
              )}
              {tab === "bangla" && (
                <ul className="lib-list">
                  {(results.items as BanglaWork[]).map((w) => (
                    <li key={w.title}>
                      <button type="button" className="lib-row" onClick={() => setReading({ kind: "bangla", title: w.title })}>
                        <span className="lib-row-title">{w.title.replace(/\//g, " › ")}</span>
                        {w.snippet && <span className="lib-row-text">{w.snippet}</span>}
                        <span className="lib-row-go">{copy.read} →</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {tab === "papers" && (
                <ul className="lib-list">
                  {(results.items as Paper[]).map((p) => <PaperRow key={p.id} paper={p} copy={copy} />)}
                </ul>
              )}
              {moreLeft && (
                <button type="button" className="lib-more" disabled={status === "more"} onClick={() => load(state, results.page + 1)}>
                  {status === "more" ? copy.loading : copy.more}
                </button>
              )}
            </>
          )}
        </div>
      )}

      {reading && <Reader reading={reading} copy={copy} onClose={() => setReading(null)} onOpen={setReading} />}
    </section>
  );
}

function Toggle({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button type="button" className={`lib-toggle${on ? " is-on" : ""}`} aria-pressed={on} onClick={onClick}>
      {label}
    </button>
  );
}

function BookCard({ book, copy, lang, onRead }: { book: Book; copy: LibraryCopy; lang: Lang; onRead: (r: Reading) => void }) {
  const [noCover, setNoCover] = useState(!book.cover);
  const page = `https://openlibrary.org${book.key}`;
  const year = book.year ? new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-GB", { useGrouping: false }).format(book.year) : null;
  return (
    <li className="lib-book">
      <div className="lib-cover">
        {noCover ? (
          <span className="lib-cover-plain" aria-hidden="true"><span>{book.title}</span></span>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- a cover from Open Library, shown as it is
          <img src={`https://covers.openlibrary.org/b/id/${book.cover}-M.jpg`} alt="" loading="lazy" decoding="async" width={180} height={270}
            referrerPolicy="no-referrer" onError={() => setNoCover(true)} />
        )}
        <span className={`lib-badge lib-badge-${book.access}`}>{copy.badges[book.access]}</span>
      </div>
      <h3 className="lib-book-title">{book.title}</h3>
      <p className="lib-book-by">{[book.authors.join(", "), year].filter(Boolean).join(" · ")}</p>
      <div className="lib-book-actions">
        {book.access === "public" && book.ia && (
          <button type="button" className="lib-btn lib-btn-main" onClick={() => onRead({ kind: "archive", ia: book.ia!, title: book.title })}>{copy.readFree}</button>
        )}
        {book.access === "borrow" && (
          <a className="lib-btn lib-btn-main" href={page} rel="noopener" target="_blank" title={copy.borrowNote}>{copy.borrow}</a>
        )}
        {book.access === "none" && (
          <a className="lib-btn" href={`https://www.rokomari.com/search?term=${encodeURIComponent(book.title)}`} rel="noopener" target="_blank">{copy.buy}</a>
        )}
        <a className="lib-btn lib-btn-quiet" href={page} rel="noopener" target="_blank">{copy.details}</a>
      </div>
    </li>
  );
}

function PaperRow({ paper, copy }: { paper: Paper; copy: LibraryCopy }) {
  const meta = [paper.authors.join(", ") + (paper.authors.length >= 3 ? " …" : ""), paper.year, paper.where].filter(Boolean).join(" · ");
  return (
    <li className="lib-paper">
      <span className="lib-type">{copy.types[paper.type] ?? copy.types.other}</span>
      <h3 className="lib-paper-title">{paper.title}</h3>
      {meta && <p className="lib-paper-meta">{meta}</p>}
      <div className="lib-book-actions">
        {paper.pdf && <a className="lib-btn lib-btn-main" href={paper.pdf} rel="noopener nofollow" target="_blank">{copy.pdf}</a>}
        {paper.url && <a className={`lib-btn${paper.pdf ? " lib-btn-quiet" : " lib-btn-main"}`} href={paper.url} rel="noopener nofollow" target="_blank">{copy.openCopy}</a>}
      </div>
    </li>
  );
}

function School({ copy }: { copy: LibraryCopy }) {
  const s = copy.school;
  return (
    <div className="lib-school">
      <h2>{s.title}</h2>
      <p>{s.text}</p>
      <ol>{s.steps.map((step) => <li key={step}>{step}</li>)}</ol>
      <a className="lib-btn lib-btn-main" href="https://nctb.gov.bd/" rel="noopener" target="_blank">{s.open}</a>
      <p className="lib-school-warn">{s.warn}</p>
    </div>
  );
}

/** The reader: a full-screen window over the page, for an Internet Archive book or a Bangla Wikisource text. */
function Reader({ reading, copy, onClose, onOpen }: { reading: Reading; copy: LibraryCopy; onClose: () => void; onOpen: (r: Reading) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);
  // What came back, and for which title: while it is for another title, the new one is still loading.
  const [loaded, setLoaded] = useState<{ for: string; page: BanglaPage | null } | null>(null);
  const page = reading.kind === "bangla" && loaded?.for === reading.title ? loaded.page : null;
  const failed = reading.kind === "bangla" && loaded?.for === reading.title && !loaded.page;
  // The work's chapters, kept while reading them one by one.
  const [book, setBook] = useState<{ title: string; chapters: string[] } | null>(null);
  const [size, setSize] = useState(19);

  useEffect(() => {
    const d = dialog.current;
    if (d && !d.open) d.showModal();
    document.documentElement.classList.add("lib-reading");
    return () => document.documentElement.classList.remove("lib-reading");
  }, []);

  useEffect(() => {
    if (reading.kind !== "bangla") return;
    let live = true;
    fetch(`/api/library/bangla?read=${encodeURIComponent(reading.title)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((p: BanglaPage) => {
        if (!live) return;
        setLoaded({ for: reading.title, page: p });
        if (p.chapters.length) setBook({ title: p.title, chapters: p.chapters });
        else setBook((b) => (b && p.title.startsWith(`${b.title}/`) ? b : null));
        body.current?.scrollTo({ top: 0 });
      })
      .catch(() => live && setLoaded({ for: reading.title, page: null }));
    return () => { live = false; };
  }, [reading]);

  const at = book && page ? book.chapters.indexOf(page.title) : -1;
  const openTitle = (title: string) => onOpen({ kind: "bangla", title });
  const name = reading.kind === "archive" ? reading.title : (page?.title ?? reading.title).replace(/\//g, " › ");
  const outside = reading.kind === "archive"
    ? `https://archive.org/details/${encodeURIComponent(reading.ia)}`
    : `https://bn.wikisource.org/wiki/${encodeURIComponent((page?.title ?? reading.title).replace(/ /g, "_"))}`;

  return (
    <dialog ref={dialog} className="lib-reader" onClose={onClose} aria-label={name}>
      <div className="lib-reader-bar">
        <p className="lib-reader-title">{name}</p>
        {reading.kind === "bangla" && (
          <span className="lib-reader-size">
            <button type="button" onClick={() => setSize((s) => Math.max(15, s - 2))} aria-label={copy.smaller}>অ−</button>
            <button type="button" onClick={() => setSize((s) => Math.min(29, s + 2))} aria-label={copy.bigger}>অ+</button>
          </span>
        )}
        <button type="button" className="lib-reader-close" onClick={() => dialog.current?.close()} aria-label={copy.close}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </div>

      {reading.kind === "archive" ? (
        <div className="lib-reader-frame">
          <iframe src={`https://archive.org/embed/${encodeURIComponent(reading.ia)}`} title={reading.title} allowFullScreen
            sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox" referrerPolicy="no-referrer" />
          <p className="lib-reader-note">{copy.archiveFrom} <a href={outside} rel="noopener" target="_blank">{copy.archiveOpen}</a></p>
        </div>
      ) : (
        <div className="lib-reader-body" ref={body}>
          <article className="lib-text" style={{ fontSize: size }} lang="bn">
            {failed && <p>{copy.failed}</p>}
            {!failed && !page && <p className="lib-count">{copy.loading}</p>}
            {page?.blocks.map((b, i) => <p key={i}>{b}</p>)}
            {page && page.chapters.length > 0 && (
              <nav className="lib-chapters" aria-label={copy.contents}>
                <h2>{copy.contents}</h2>
                <ol>{page.chapters.map((c) => <li key={c}><button type="button" onClick={() => openTitle(c)}>{c.startsWith(`${page.title}/`) ? c.slice(page.title.length + 1) : c.replace(/\//g, " › ")}</button></li>)}</ol>
              </nav>
            )}
            {book && at >= 0 && (
              <nav className="lib-turn" aria-label={copy.chapters}>
                {at > 0 ? <button type="button" onClick={() => openTitle(book.chapters[at - 1])}>← {copy.prev}</button> : <button type="button" onClick={() => openTitle(book.title)}>← {copy.contents}</button>}
                {at < book.chapters.length - 1 && <button type="button" onClick={() => openTitle(book.chapters[at + 1])}>{copy.next} →</button>}
              </nav>
            )}
            {page && <p className="lib-reader-note">{copy.readerFrom} <a href={outside} rel="noopener" target="_blank">{copy.readerOpen}</a></p>}
          </article>
        </div>
      )}
    </dialog>
  );
}
