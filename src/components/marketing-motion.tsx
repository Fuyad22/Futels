"use client";

import { useEffect } from "react";

// Wires up scroll reveals, nav active-section tracking and hero pointer
// parallax for the marketing page. Renders nothing; the page stays a Server
// Component and everything is fully visible without JS.
export function MarketingMotion() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".futels-marketing");
    if (!root) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cleanups: Array<() => void> = [];

    const revealTargets = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]"));
    if (reduceMotion || !("IntersectionObserver" in window)) {
      revealTargets.forEach((el) => el.classList.add("is-in"));
    } else {
      // Anything already on screen is marked visible before hiding the rest,
      // so above-the-fold content never flickers.
      const viewportHeight = window.innerHeight;
      revealTargets.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < viewportHeight && rect.bottom > 0) el.classList.add("is-in");
      });

      const revealObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add("is-in");
            revealObserver.unobserve(entry.target);
          }
        },
        { rootMargin: "0px 0px -7% 0px", threshold: 0 }
      );
      revealTargets.forEach((el) => {
        if (!el.classList.contains("is-in")) revealObserver.observe(el);
      });
      root.classList.add("motion-ready");
      cleanups.push(() => revealObserver.disconnect());
    }

    const navLinks = Array.from(root.querySelectorAll<HTMLAnchorElement>(".nav-links a[href^='#']"));
    const sections = navLinks
      .map((link) => document.getElementById(link.hash.slice(1)))
      .filter((section): section is HTMLElement => section !== null);
    if (sections.length > 0 && "IntersectionObserver" in window) {
      const navObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const link = navLinks.find((a) => a.hash === `#${entry.target.id}`);
            if (!link) continue;
            if (entry.isIntersecting) {
              navLinks.forEach((a) => a.classList.toggle("is-active", a === link));
            } else if (link.classList.contains("is-active")) {
              link.classList.remove("is-active");
            }
          }
        },
        { rootMargin: "-45% 0px -50% 0px" }
      );
      sections.forEach((section) => navObserver.observe(section));
      cleanups.push(() => navObserver.disconnect());
    }

    const heroArt = root.querySelector<HTMLElement>(".hero-art");
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    if (heroArt && finePointer && !reduceMotion) {
      let frame = 0;
      let x = 0;
      let y = 0;
      const onPointerMove = (event: PointerEvent) => {
        x = (event.clientX / window.innerWidth) * 2 - 1;
        y = (event.clientY / window.innerHeight) * 2 - 1;
        if (frame) return;
        frame = requestAnimationFrame(() => {
          frame = 0;
          heroArt.style.setProperty("--mx", x.toFixed(3));
          heroArt.style.setProperty("--my", y.toFixed(3));
        });
      };
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      cleanups.push(() => {
        window.removeEventListener("pointermove", onPointerMove);
        cancelAnimationFrame(frame);
      });
    }

    return () => cleanups.forEach((cleanup) => cleanup());
  }, []);

  return null;
}
