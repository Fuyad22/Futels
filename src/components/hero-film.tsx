"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** One screen size's files, all the same shape: the film, a light copy of it for slow internet, its first frame and the picture of all the tiles. */
export type FilmSet = { video: string; light: string; first: string; last: string; width: number; height: number };

const PHONE = "(max-width: 760px)";
const REDUCED = "(prefers-reduced-motion: reduce)";

// The first moments belong to the words and buttons, so the film (0.7 MB on a phone) starts this long after the page has
// loaded, or at the visitor's first touch, scroll, key or mouse move after that, whichever comes first.
const AFTER_LOAD_MS = 3000;
const SIGNS = ["pointermove", "pointerdown", "touchstart", "wheel", "scroll", "keydown"];

// The film's timing, as in brand/home-3d/home_anim.py (frames count from 1): a product's symbol comes into view every
// STEP frames from frame FIRST, and its tile starts to turn away SHOWN frames later. After the last one all the tiles open.
const FPS = 30, FIRST = 26, STEP = 26, SHOWN = 18;

/** Which product the tile shows at this moment of the film; -1 for none. */
function productAt(seconds: number, count: number) {
  const frame = Math.round(seconds * FPS) + 1 - FIRST;
  const index = Math.floor(frame / STEP);
  return index >= 0 && index < count && frame - index * STEP < SHOWN ? index : -1;
}

/**
 * The copy that suits the visitor's internet. The sharp film needs about 0.8 Mbps to play without stopping. Chrome,
 * Edge and most Android browsers tell us the speed; Safari and Firefox don't, so they get the sharp film.
 */
function quality(): "sharp" | "light" | "still" {
  const net = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string; downlink?: number } }).connection;
  if (net?.saveData || net?.effectiveType?.endsWith("2g")) return "still";   // "2g" or "slow-2g"
  return (net?.downlink ?? 10) < 1.2 ? "light" : "sharp";
}

/**
 * The hero's short 3D film: plays by itself, silently, and loops (the clip ends where it starts, and rests on all
 * the tiles in between). Before it starts you see its first frame. Under the tile stands the name of the product it
 * shows. It stops while the hero is off screen, to save battery. Reduced motion, data saver or very slow internet:
 * the picture of all the tiles only, and no film download; the same picture shows where the browser won't autoplay.
 * There is no pause button, by choice: a visitor who doesn't want movement gets the still picture through their
 * device's "reduce motion" setting.
 */
export function HeroFilm({ desktop, phone, names }: { desktop: FilmSet; phone: FilmSet; names: ReactNode[] }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const [still, setStill] = useState(false);   // show the picture of all the tiles over the film
  const [product, setProduct] = useState(-1);
  const count = names.length;

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let live = true;
    const showStill = () => { if (live) setStill(true); };
    const copy = matchMedia(REDUCED).matches ? "still" : quality();
    if (copy === "still") {
      queueMicrotask(showStill);
      return () => { live = false; };
    }
    const files = matchMedia(PHONE).matches ? phone : desktop;

    // The name follows the film's own clock, so it stays right when the film pauses or waits for the internet.
    let request = 0;
    const onFrame: VideoFrameRequestCallback = (_, { mediaTime }) => {
      setProduct(productAt(mediaTime, count));
      request = video.requestVideoFrameCallback(onFrame);
    };
    const onTime = () => setProduct(productAt(video.currentTime, count));
    const byFrame = "requestVideoFrameCallback" in HTMLVideoElement.prototype;   // not in older Firefox
    if (byFrame) request = video.requestVideoFrameCallback(onFrame);
    else video.addEventListener("timeupdate", onTime);

    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) video.pause();
      else video.play().catch((error: DOMException) => {
        if (error.name !== "AbortError") showStill();   // AbortError: paused again, or left the page, while it was loading
      });
    });

    let timer = 0;
    const stopWaiting = () => {
      window.removeEventListener("load", wait);
      window.clearTimeout(timer);
      SIGNS.forEach((sign) => window.removeEventListener(sign, start));
    };
    const start = () => {
      stopWaiting();
      video.src = copy === "light" ? files.light : files.video;
      seen.observe(video);
    };
    const wait = () => {
      const [visit] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
      const left = (visit?.loadEventStart || performance.now()) + AFTER_LOAD_MS - performance.now();
      if (left <= 0) return start();   // came here from another page of the site
      timer = window.setTimeout(start, left);
      SIGNS.forEach((sign) => window.addEventListener(sign, start, { passive: true }));
    };
    if (document.readyState === "complete") wait();
    else window.addEventListener("load", wait);
    return () => {
      live = false;
      stopWaiting();
      seen.disconnect();
      if (byFrame) video.cancelVideoFrameCallback(request);
      else video.removeEventListener("timeupdate", onTime);
      video.pause();
      video.removeAttribute("src");
      video.load();
    };
  }, [desktop, phone, count]);

  return (
    <div className="sx-media film" data-still={still ? "" : undefined} aria-hidden="true">
      <div className="film-box">
        <picture>
          <source media={`${REDUCED} and ${PHONE}`} srcSet={phone.last} width={phone.width} height={phone.height} />
          <source media={REDUCED} srcSet={desktop.last} />
          <source media={PHONE} srcSet={phone.first} width={phone.width} height={phone.height} />
          <img className="sx-poster" src={desktop.first} alt="" width={desktop.width} height={desktop.height} fetchPriority="high" />
        </picture>
        <video
          ref={videoRef} className="sx-poster film-video" data-on={started ? "" : undefined}
          muted loop playsInline preload="none" tabIndex={-1} disablePictureInPicture
          onPlaying={() => { setStill(false); setStarted(true); }}
          onError={() => setStill(true)}
        />
        {still ? (
          <picture>
            <source media={PHONE} srcSet={phone.last} width={phone.width} height={phone.height} />
            <img className="sx-poster film-last" src={desktop.last} alt="" width={desktop.width} height={desktop.height} />
          </picture>
        ) : null}
        {names.map((name, i) => <p key={i} className="film-name" data-on={i === product && !still ? "" : undefined}>{name}</p>)}
      </div>
    </div>
  );
}
