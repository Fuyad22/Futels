"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { ArrowRightIcon } from "@/components/icons";
import { SampleAd, SampleChart, SampleList, SamplePalette, SamplePhone, SampleSearch, SampleWindow, type Fit, type SampleProps } from "@/components/web-sample";
import type { SampleKind, SampleSite, SampleWords } from "@/lib/web-examples";

/** One group of services, already translated on the server (components/pages/futels-web.tsx). */
export type BuilderGroup = {
  slug: string;
  title: string;
  intro: string;
  services: { slug: string; name: string; summary: string; includes: string[] }[];
};

export type BuilderLabels = {
  title: string;
  hint: string;
  yourName: string;
  kind: string;
  sample: string;
  picture: string; // what the sample shows, for screen readers
  selected: string; // "{n} selected"
  clear: string;
  quote: string;
};

// A simple line icon per service (24×24, drawn with the text colour; no image files).
const ICONS: Record<string, string> = {
  "web-development": "M3 5h18v14H3zM3 9h18M6.5 7h.01M9 7h.01",
  "web-apps": "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  android: "M7.5 3h9a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2",
  frontend: "M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 6l-3 12",
  backend: "M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6",
  "web-design": "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z",
  "ui-ux": "M5 3l14 7-6 2-2 6z",
  "responsive-design": "M2 5h13v10H2zM6 19h5M18 8h4v12h-4z",
  seo: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4",
  "meta-ads": "M3 11v2a1 1 0 0 0 1 1h3l6 4V6L7 10H4a1 1 0 0 0-1 1zM17 9a4 4 0 0 1 0 6",
  "google-ads": "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 11.5v1",
  analytics: "M3 20h18M7 16v-4M12 16V8M17 16V5",
  speed: "M13 2L4 14h7l-1 8 9-12h-7z",
  sslcommerz: "M3 6h18v12H3zM3 10h18M7 15h4",
  security: "M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6zM9.5 12l2 2 3.5-4",
};

// While nothing is chosen yet, the sample shows what the group of services on screen is about.
const PREVIEW: Record<string, string[]> = {
  build: ["web-development", "web-apps", "android", "backend"],
  design: ["web-design", "ui-ux"],
  marketing: ["seo", "meta-ads", "analytics"],
  run: ["speed", "sslcommerz", "security"],
};

/** On phones and tablets: a close-up of what one service adds to the sample, inside its row. */
function CloseUp({ slug, ...sample }: Omit<SampleProps, "on"> & { slug: string }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setShown(true), 260); // once the row has opened, so the change is seen
    return () => clearTimeout(timer);
  }, []);
  const props = { ...sample, on: (service: string) => shown && service === slug };
  const fit = useFit(shown && slug === "responsive-design");
  return (
    <div className="fwb-close smp" data-piece={slug} aria-hidden="true">
      {slug === "seo" || slug === "google-ads" ? <SampleSearch {...props} />
        : slug === "meta-ads" ? <SampleAd {...props} />
        : slug === "web-apps" ? <SampleList {...props} />
        : slug === "analytics" ? <SampleChart {...props} />
        : slug === "android" || slug === "sslcommerz" ? <SamplePhone {...props} />
        : <SampleWindow {...props} fit={fit} />}
      {slug === "web-design" && <SamplePalette {...props} />}
    </div>
  );
}

/** "Works on every screen": the window narrows to a tablet, then a phone, then opens again. */
function useFit(on: boolean): Fit {
  const [fit, setFit] = useState<Fit>("wide");
  useEffect(() => {
    if (!on || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const steps: [Fit, number][] = [["tablet", 250], ["phone", 1450], ["wide", 2750]];
    const timers = steps.map(([to, ms]) => setTimeout(() => setFit(to), ms));
    return () => {
      timers.forEach(clearTimeout);
      setFit("wide");
    };
  }, [on]);
  return fit;
}

/**
 * The top of the Futels Web page: the words and the list of services on the left, one sample website on
 * the right. Tapping a service adds it to the quote and to the sample; typing a business name puts it on
 * the sample (it stays in the browser). "Get a quote" opens the contact form with the choices written in.
 * Without JavaScript the list shows everything and the page's quote buttons still work.
 */
export function WebBuilder({ groups, labels, sites, words, lang, quoteHref, children, after }: {
  groups: BuilderGroup[];
  labels: BuilderLabels;
  sites: SampleSite[];
  words: SampleWords;
  lang: "en" | "bn";
  quoteHref: string;
  /** The page's headline and buttons. */
  children: ReactNode;
  /** Small print under the list. */
  after?: ReactNode;
}) {
  const [picked, setPicked] = useState<string[]>([]);
  const [peek, setPeek] = useState("");
  const [linked, setLinked] = useState("");
  const [near, setNear] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const [kind, setKind] = useState<SampleKind>(sites[0].kind);
  const [typed, setTyped] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const site = sites.find((s) => s.kind === kind) ?? sites[0];
  const name = typed.trim() || site.name;
  const preview = picked.length || peek || linked ? [] : (PREVIEW[near] ?? []);
  const on = (slug: string) => picked.includes(slug) || slug === peek || slug === linked || preview.includes(slug);
  const fit = useFit(on("responsive-design"));
  const sample = { site, name, words, on };

  // Every "Get a quote" button on the page carries the choices to the contact form.
  const href = picked.length ? `${quoteHref}&services=${picked.join(",")}` : quoteHref;
  useEffect(() => {
    document.querySelectorAll<HTMLAnchorElement>("a[data-quote]").forEach((a) => a.setAttribute("href", href));
  }, [href]);

  // A link such as /futels-web#seo or #marketing goes to that service or group and opens it.
  useEffect(() => {
    const open = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      const service = groups.flatMap((g) => g.services).some((s) => s.slug === id);
      if (!service && !groups.some((g) => g.slug === id)) return;
      setLinked(service ? id : "");
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: service ? "center" : "start" }));
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, [groups]);

  // The top of the page is drawn first; the closed descriptions wait (see "the top first" in marketing-futels-web.css). Once the top
  // is on screen they are laid out as well, so screen readers, searching and printing always have the whole page.
  useEffect(() => {
    const page = listRef.current?.closest(".fwb-page");
    let wait: ReturnType<typeof setTimeout> | undefined;
    const frame = requestAnimationFrame(() => { wait = setTimeout(() => page?.setAttribute("data-ready", ""), 200); });
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(wait);
    };
  }, []);

  // Which group is in the middle of the screen (the sample only stays beside the list on wide screens).
  useEffect(() => {
    const list = listRef.current;
    if (!list || !("IntersectionObserver" in window)) return;
    const watch = new IntersectionObserver(
      (entries) => entries.forEach((e) => setNear((now) => (e.isIntersecting ? e.target.id : now === e.target.id ? "" : now))),
      { rootMargin: "-55% 0px -44% 0px" }
    );
    list.querySelectorAll(".fwb-group").forEach((group) => watch.observe(group));
    return () => watch.disconnect();
  }, []);

  const toggle = (slug: string) => {
    setLinked("");
    setPeek("");
    setPicked((now) => (now.includes(slug) ? now.filter((s) => s !== slug) : [...now, slug]));
  };

  // With a mouse, resting on a service shows its piece on the sample before you choose it.
  const enter = (event: PointerEvent, slug: string) => {
    if (event.pointerType !== "mouse") return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setPeek(slug), 110);
  };
  const leave = () => {
    clearTimeout(timer.current);
    setPeek("");
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  // The other kinds' pictures load when someone reaches for the choice, not before.
  const warm = () => sites.forEach((s) => { new Image().src = `/media/web/${s.kind}.webp`; });

  const count = lang === "bn" ? picked.length.toLocaleString("bn-BD") : String(picked.length);

  return (
    <div className="fwb-split">
      <noscript><style>{`.fwb-more{grid-template-rows:1fr!important;visibility:visible!important}.fwb-tick,.fwb-controls{display:none!important}`}</style></noscript>

      <div className="fwb-hero">{children}</div>

      <div className="fwb-stage">
        <div className="fwb-panel">
          <div className="fwb-comp smp" role="img" aria-label={labels.picture}>
            <SampleSearch {...sample} />
            <SampleWindow {...sample} fit={fit}><span className="smp-open"><i /><i /><i /><i /></span></SampleWindow>
            <div className="smp-under"><SampleAd {...sample} /><SampleList {...sample} /><SampleChart {...sample} /></div>
            <SamplePhone {...sample} />
            <p className="smp-tag">{labels.sample}</p>
            <SamplePalette {...sample} />
          </div>
          <div className="fwb-controls">
            <input
              type="text" className="fwb-name" value={typed} onChange={(e) => setTyped(e.target.value)} maxLength={24}
              aria-label={labels.yourName} placeholder={labels.yourName} autoComplete="off" spellCheck={false} enterKeyHint="done"
              onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
            />
            <fieldset className="fwb-kinds" onPointerEnter={warm} onFocus={warm}>
              <legend className="sr-only">{labels.kind}</legend>
              {sites.map((s) => (
                <label key={s.kind}>
                  <input type="radio" name="fwb-kind" value={s.kind} checked={kind === s.kind} onChange={() => setKind(s.kind)} />
                  <span>{s.label}</span>
                </label>
              ))}
            </fieldset>
          </div>
        </div>
      </div>

      <div className="fwb-list" ref={listRef}>
        <h2>{labels.title}</h2>
        <p className="fwb-hint">{labels.hint}</p>
        {groups.map((g) => (
          <section key={g.slug} id={g.slug} className="fwb-group" aria-labelledby={`fwb-${g.slug}`}>
            <h3 id={`fwb-${g.slug}`}>{g.title}</h3>
            <p>{g.intro}</p>
            <ul>
              {g.services.map((s) => {
                const chosen = picked.includes(s.slug);
                const open = chosen || linked === s.slug;
                return (
                  <li key={s.slug} id={s.slug} className="fwb-row" data-open={open ? "" : undefined} onPointerEnter={(e) => enter(e, s.slug)} onPointerLeave={leave}>
                    <label>
                      <input type="checkbox" checked={chosen} onChange={() => toggle(s.slug)} aria-describedby={`fwb-more-${s.slug}`} />
                      <svg className="fwb-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[s.slug] ?? ICONS["web-development"]} /></svg>
                      <span>{s.name}</span>
                      <span className="fwb-tick" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path className="fwb-plus" d="M12 6v12M6 12h12" /><path className="fwb-check" d="M6.5 12.5l3.8 3.8 7.4-8" /></svg></span>
                    </label>
                    <div className="fwb-more" id={`fwb-more-${s.slug}`}>
                      <div>
                        {open && <CloseUp slug={s.slug} site={site} name={name} words={words} />}
                        <p>{s.summary}</p>
                        <ul>{s.includes.map((item) => <li key={item}>{item}</li>)}</ul>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        {after}
        <div className="fwb-tray" data-open={picked.length ? "" : undefined} aria-live="polite" style={{ "--n": picked.length } as CSSProperties}>
          <span>{labels.selected.replace("{n}", count)}</span>
          <button type="button" onClick={() => setPicked([])} tabIndex={picked.length ? 0 : -1}>{labels.clear}</button>
          <a className="pill pill-dark" href={href} tabIndex={picked.length ? 0 : -1}>{labels.quote} <ArrowRightIcon /></a>
        </div>
      </div>
    </div>
  );
}
