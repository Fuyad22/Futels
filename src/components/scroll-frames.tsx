"use client";

import { useEffect, useRef, type ReactNode } from "react";
import "@/app/marketing-scroll-frames.css";

/** One set of pre-rendered frames: `${path}/0001.webp` … `${path}/${count}.webp`. */
export type FrameSet = { path: string; count: number; width: number; height: number };
export type ScrollBeat = { title: string; text: string; icon?: string };

const frameUrl = (set: FrameSet, i: number) => `${set.path}/${String(i + 1).padStart(4, "0")}.webp`;
const PHONE = "(max-width: 760px)";

/**
 * A scroll-scrubbed 3D scene. The section is a few screens tall; its stage sticks to the screen and a
 * canvas draws the pre-rendered frame that matches how far you have scrolled, while short text beats
 * change beside it. Frames start loading only when the section is near, coarse frames first so a fast
 * scroll always has something close to draw; most of them wait for the first touch or scroll, so they
 * don't hold up the page on a slow phone. Reduced motion or data saver: the finished last frame and all
 * beats, with no tall scroll and no frame downloads.
 */
export function ScrollFrames({
  id,
  label,
  desktop,
  phone,
  beats,
  cutoffs,
  cta,
  intro,
  className,
}: {
  id: string;
  /** Accessible name for the scene (the canvas itself is decorative). */
  label: string;
  desktop: FrameSet;
  phone: FrameSet;
  beats: ScrollBeat[];
  /** Scroll progress (0–1) at which each beat starts; the first is 0. */
  cutoffs: number[];
  cta?: { label: string; href: string };
  /** Optional first beat with its own content (e.g. the page's title when the scene is the page top). */
  intro?: ReactNode;
  className?: string;
}) {
  const rootRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const posterRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const poster = posterRef.current;
    const ctx = canvas?.getContext("2d");
    if (!root || !canvas || !poster || !ctx) return;
    const beatEls = Array.from(root.querySelectorAll<HTMLElement>("[data-beat]"));

    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const phoneMq = matchMedia(PHONE);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || saveData) {
      // Still: the finished scene and every beat at once.
      const source = poster.parentElement?.querySelector("source");
      if (source) source.srcset = frameUrl(phone, phone.count - 1);
      poster.src = frameUrl(desktop, desktop.count - 1);
      root.dataset.mode = "still";
      return;
    }

    let set = phoneMq.matches ? phone : desktop;
    let images: HTMLImageElement[] = [];
    let ready: boolean[] = [];
    let queue: number[] = [];
    let inFlight = 0;
    let started = false;
    let all = false; // every fourth frame at first; the others when the visitor starts to move, or after a few seconds
    let near = false;
    let cur = 0;
    let target = 0;
    let raf = 0;
    let drawn: HTMLImageElement | null = null;

    /** Load order: every 16th frame, then every 8th, 4th, 2nd, then the rest. */
    const order = (n: number) => {
      const seen = new Set<number>();
      const out: number[] = [];
      for (const step of [16, 8, 4, 2, 1]) {
        for (let i = 0; i < n; i += step) if (!seen.has(i)) { seen.add(i); out.push(i); }
      }
      if (!seen.has(n - 1)) out.push(n - 1);
      return out;
    };

    const pump = () => {
      while (inFlight < 6 && queue.length && (all || queue[0] % 4 === 0)) {
        const i = queue.shift()!;
        const img = new Image();
        img.decoding = "async";
        const mySet = set;
        inFlight++;
        img.onload = img.onerror = () => {
          inFlight--;
          // (a frame of the other set, if the screen switched between phone and computer frames meanwhile)
          if (mySet === set) {
            if (img.naturalWidth) ready[i] = true;
            if (Math.abs(i - Math.round(cur)) <= 16) draw(true);
          }
          pump();
        };
        img.src = frameUrl(set, i);
        images[i] = img;
      }
    };

    const start = () => {
      images = [];
      ready = [];
      queue = order(set.count);
      started = true;
      pump();
    };

    const nearest = (i: number) => {
      for (let d = 0; d < set.count; d++) {
        if (ready[i - d]) return images[i - d];
        if (ready[i + d]) return images[i + d];
      }
      return null;
    };

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(canvas.clientWidth * dpr);
      const h = Math.round(canvas.clientHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        return true;
      }
      return false;
    };

    function draw(force = false) {
      const img = nearest(Math.round(cur));
      if (!img || (img === drawn && !force)) return;
      const cw = canvas!.width;
      const ch = canvas!.height;
      // Cover the canvas; keep the shield (right of centre in the desktop frames) in view.
      const s = Math.max(cw / set.width, ch / set.height);
      const w = set.width * s;
      const h = set.height * s;
      const ax = set === desktop ? 0.66 : 0.5;
      ctx!.clearRect(0, 0, cw, ch);
      ctx!.drawImage(img, (cw - w) * ax, (ch - h) * 0.5, w, h);
      drawn = img;
      if (!root!.dataset.drawn) root!.dataset.drawn = "";
    }

    const tick = () => {
      raf = 0;
      cur += (target - cur) * 0.18;
      if (Math.abs(target - cur) < 0.02) cur = target;
      draw();
      if (cur !== target) raf = requestAnimationFrame(tick);
    };

    const onScroll = () => {
      const r = root.getBoundingClientRect();
      const span = r.height - window.innerHeight;
      const p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
      target = p * (set.count - 1);
      let beat = 0;
      cutoffs.forEach((c, i) => { if (p >= c) beat = i; });
      beatEls.forEach((el, i) => el.toggleAttribute("data-on", i === beat));
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onResize = () => {
      const want = phoneMq.matches ? phone : desktop;
      if (want !== set) {
        // Keep the same moment of the scene when switching frame sets.
        const p = cur / (set.count - 1);
        set = want;
        cur = target = p * (set.count - 1);
        drawn = null;
        if (started) start();
      }
      if (size()) draw(true);
      onScroll();
    };

    const rest = () => {
      if (all) return;
      all = true;
      if (started) pump();
    };
    const restTimer = setTimeout(rest, 4000);
    const moves = ["touchstart", "wheel", "keydown", "scroll"] as const;
    moves.forEach((name) => window.addEventListener(name, rest, { passive: true, once: true }));

    const io = new IntersectionObserver(
      ([e]) => {
        near = e.isIntersecting;
        if (near && !started) start();
        if (near) onScroll();
      },
      { rootMargin: "100% 0px" },
    );
    io.observe(root);
    size();
    onScroll();
    const scroll = () => { if (near) onScroll(); };
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      io.disconnect();
      clearTimeout(restTimer);
      moves.forEach((name) => window.removeEventListener(name, rest));
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(raf);
      queue = [];
    };
  }, [desktop, phone, cutoffs]);

  return (
    <section ref={rootRef} className={className ? `sx ${className}` : "sx"} aria-label={label} id={id}>
      <div className="sx-stage">
        <div className="sx-media" aria-hidden="true">
          <picture>
            <source media={PHONE} srcSet={frameUrl(phone, 0)} width={phone.width} height={phone.height} />
            <img ref={posterRef} className="sx-poster" src={frameUrl(desktop, 0)} alt="" width={desktop.width} height={desktop.height} fetchPriority={intro ? "high" : undefined} />
          </picture>
          <canvas ref={canvasRef} className="sx-canvas" />
        </div>
        <div className="sx-copy wrap">
          <div className="sx-beats">
            {intro ? (
              <div className="sx-beat sx-intro" data-beat={0} data-on="">
                {intro}
              </div>
            ) : null}
            {beats.map((b, i) => (
              <div key={b.title} className="sx-beat" data-beat={i + (intro ? 1 : 0)} data-on={i === 0 && !intro ? "" : undefined}>
                {/* eslint-disable-next-line @next/next/no-img-element -- a small static SVG (the product's app icon) */}
                {b.icon ? <img className="sx-beat-icon" src={b.icon} alt="" width={52} height={52} loading="lazy" /> : null}
                <h2 className="sx-title">{b.title}</h2>
                <p className="sx-text">{b.text}</p>
                {cta && i === beats.length - 1 ? (
                  <p className="sx-cta">
                    <a className="pill pill-dark pill-lg" href={cta.href}>{cta.label}</a>
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
