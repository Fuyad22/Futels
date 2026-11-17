"use client";

import { useEffect } from "react";

// Endless CSS animations (pulsing dots, floating shapes, the looping demos) keep a phone's main
// thread busy on every frame, even when they are scrolled far out of sight. This pauses each one
// while its element is off screen: the element gets .anim-off (marketing.css), which only sets
// animation-play-state, so the animation picks up exactly where it stopped when it comes back.
// An element still playing a one-off entrance (e.g. fin-pop before fin-float) is left alone until
// that has finished. Renders nothing; it sits in SiteNav, so every public page has it.
export function OffscreenPause() {
  useEffect(() => {
    if (!("IntersectionObserver" in window) || typeof document.getAnimations !== "function") return;
    const watched = new WeakSet<Element>();
    const busyWithEntrance = (el: Element) =>
      el.getAnimations({ subtree: true }).some((a) => {
        const effect = a.effect as KeyframeEffect | null;
        return effect?.target === el && effect.getTiming().iterations !== Infinity && a.playState === "running";
      });
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const el = entry.target;
          if (entry.isIntersecting) el.classList.remove("anim-off");
          else if (!busyWithEntrance(el)) el.classList.add("anim-off");
        }
      },
      { rootMargin: "200px 0px" }
    );
    const watch = (el: Element | null | undefined) => {
      if (!el || watched.has(el)) return;
      watched.add(el);
      observer.observe(el);
    };
    for (const animation of document.getAnimations()) {
      const effect = animation.effect as KeyframeEffect | null;
      if (effect?.getTiming().iterations === Infinity) watch(effect.target);
    }
    // Animations that start later (a tab opened, a scan started, a hover) are picked up as they begin.
    const onStart = (event: AnimationEvent) => {
      const el = event.target;
      if (!(el instanceof Element) || watched.has(el)) return;
      if (getComputedStyle(el, event.pseudoElement || null).animationIterationCount.includes("infinite")) watch(el);
    };
    document.addEventListener("animationstart", onStart);
    return () => {
      document.removeEventListener("animationstart", onStart);
      observer.disconnect();
    };
  }, []);

  return null;
}
