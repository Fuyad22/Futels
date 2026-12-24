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
        // A part still waiting to be laid out (content-visibility) isn't on screen, and measuring it would lay it out now.
        if (typeof el.checkVisibility === "function" && !el.checkVisibility({ contentVisibilityAuto: true })) return;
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
        // Start a little before a part comes on screen, so quick scrolling never shows an empty gap.
        { rootMargin: "0px 0px 25% 0px", threshold: 0 }
      );
      revealTargets.forEach((el) => {
        if (!el.classList.contains("is-in")) revealObserver.observe(el);
      });
      root.classList.add("motion-ready");
      cleanups.push(() => revealObserver.disconnect());
    }

    const navLinks = Array.from(root.querySelectorAll<HTMLAnchorElement>(".nav-links a[href*='#']"));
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
              navLinks.forEach((a) => a.toggleAttribute("data-active", a === link));
            } else {
              link.removeAttribute("data-active");
            }
          }
        },
        { rootMargin: "-45% 0px -50% 0px" }
      );
      sections.forEach((section) => navObserver.observe(section));
      cleanups.push(() => navObserver.disconnect());
    }

    const parallaxLayers = Array.from(root.querySelectorAll<HTMLElement>("[data-parallax]"));
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    if (parallaxLayers.length > 0 && finePointer && !reduceMotion) {
      let frame = 0;
      let x = 0;
      let y = 0;
      const onPointerMove = (event: PointerEvent) => {
        x = (event.clientX / window.innerWidth) * 2 - 1;
        y = (event.clientY / window.innerHeight) * 2 - 1;
        if (frame) return;
        frame = requestAnimationFrame(() => {
          frame = 0;
          for (const layer of parallaxLayers) {
            layer.style.setProperty("--mx", x.toFixed(3));
            layer.style.setProperty("--my", y.toFixed(3));
          }
        });
      };
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      cleanups.push(() => {
        window.removeEventListener("pointermove", onPointerMove);
        cancelAnimationFrame(frame);
      });
    }

    const magneticEls = Array.from(root.querySelectorAll<HTMLElement>("[data-magnetic]"));
    if (magneticEls.length > 0 && finePointer && !reduceMotion) {
      const reach = 70;
      const strength = 0.32;
      let magX = 0;
      let magY = 0;
      let magFrame = 0;
      const applyMagnetic = () => {
        magFrame = 0;
        for (const el of magneticEls) {
          const rect = el.getBoundingClientRect();
          const dx = magX - (rect.left + rect.width / 2);
          const dy = magY - (rect.top + rect.height / 2);
          const range = Math.max(rect.width, rect.height) / 2 + reach;
          const dist = Math.hypot(dx, dy);
          const tracking = dist < range;
          el.classList.toggle("is-tracking", tracking);
          const pull = tracking ? 1 - dist / range : 0;
          el.style.setProperty("--mag-x", `${(dx * strength * pull).toFixed(1)}px`);
          el.style.setProperty("--mag-y", `${(dy * strength * pull).toFixed(1)}px`);
        }
      };
      const onMagneticMove = (event: PointerEvent) => {
        magX = event.clientX;
        magY = event.clientY;
        if (!magFrame) magFrame = requestAnimationFrame(applyMagnetic);
      };
      window.addEventListener("pointermove", onMagneticMove, { passive: true });
      cleanups.push(() => {
        window.removeEventListener("pointermove", onMagneticMove);
        cancelAnimationFrame(magFrame);
      });
    }

    // Product preview cards tilt toward the pointer while it hovers them.
    const tiltCards = Array.from(root.querySelectorAll<HTMLElement>(".row-card .preview-frame"));
    if (tiltCards.length > 0 && finePointer && !reduceMotion) {
      const maxTilt = 7;
      for (const card of tiltCards) {
        const onTiltMove = (event: PointerEvent) => {
          const rect = card.getBoundingClientRect();
          const px = (event.clientX - rect.left) / rect.width - 0.5;
          const py = (event.clientY - rect.top) / rect.height - 0.5;
          card.style.setProperty("--tilt-x", `${(-py * maxTilt).toFixed(2)}deg`);
          card.style.setProperty("--tilt-y", `${(px * maxTilt).toFixed(2)}deg`);
        };
        const onTiltEnter = () => card.classList.add("is-tilting");
        const onTiltLeave = () => {
          card.classList.remove("is-tilting");
          card.style.setProperty("--tilt-x", "0deg");
          card.style.setProperty("--tilt-y", "0deg");
        };
        card.addEventListener("pointerenter", onTiltEnter);
        card.addEventListener("pointermove", onTiltMove);
        card.addEventListener("pointerleave", onTiltLeave);
        cleanups.push(() => {
          card.removeEventListener("pointerenter", onTiltEnter);
          card.removeEventListener("pointermove", onTiltMove);
          card.removeEventListener("pointerleave", onTiltLeave);
        });
      }
    }

    return () => cleanups.forEach((cleanup) => cleanup());
  }, []);

  return null;
}
