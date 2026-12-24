"use client";

import { useEffect } from "react";

/**
 * Lets a long page show its top sooner on slow phones. The page's CSS keeps its lower parts waiting (content-visibility;
 * see the end of marketing-home.css), and once the top is on screen this lays them out one after another, so that no
 * single step is long enough to hold up a tap. A part the visitor scrolls to sooner is laid out at once by the browser.
 * `parts`: a selector for the parts that wait. Renders nothing.
 */
export function LayOutLater({ parts }: { parts: string }) {
  useEffect(() => {
    const waiting = Array.from(document.querySelectorAll<HTMLElement>(parts));
    let timer: ReturnType<typeof setTimeout> | undefined;
    const next = () => {
      const part = waiting.shift();
      if (!part) return;
      part.setAttribute("data-laid-out", "");
      timer = setTimeout(next, 50);
    };
    const frame = requestAnimationFrame(() => { timer = setTimeout(next, 100); });
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [parts]);

  return null;
}
