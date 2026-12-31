"use client";

import { useLayoutEffect } from "react";

// Set when the visitor goes back or forward, until the next page has read it.
let wentBack = false;
if (typeof window !== "undefined") window.addEventListener("popstate", () => { wentBack = true; });

/**
 * Lets a page show its top sooner on slow phones. The parts marked with later() (lib/later.ts) and the footer wait to be laid
 * out ("the top first" in marketing.css). Once the top is on screen, this lays them out one after another, so that no single
 * step is long enough to hold up a tap. A part the visitor scrolls to sooner is laid out at once by the browser.
 * Renders nothing; it sits in SiteNav, so every public page has it.
 */
export function LayOutLater() {
  useLayoutEffect(() => {
    const waiting = Array.from(document.querySelectorAll<HTMLElement>(".futels-marketing [data-later], .futels-marketing .site-footer"));
    const layOut = (part: HTMLElement) => part.setAttribute("data-laid-out", "");
    // Going back, or following a link to a part of a page (/#contact), scrolls to that place at once: everything above it needs
    // its real height, so nothing waits.
    if (wentBack || window.location.hash) {
      wentBack = false;
      waiting.forEach(layOut);
      return;
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    const next = () => {
      const part = waiting.shift();
      if (!part) return;
      layOut(part);
      timer = setTimeout(next, 50);
    };
    const frame = requestAnimationFrame(() => { timer = setTimeout(next, 100); });
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, []);

  return null;
}
