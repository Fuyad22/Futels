"use client";

import { useEffect, useRef, useSyncExternalStore, type CSSProperties, type RefObject } from "react";
import type { SkyScene } from "@/lib/climate/sky";
import type { SkyEngine } from "@/lib/climate/sky-engine";

// The moving sky behind the Futels Climate panels, and the button that stops it. People who asked their device
// for less motion get a still sky from the start.

const KEY = "futels-climate-motion";
const listeners = new Set<() => void>();
const quiet = () => window.matchMedia("(prefers-reduced-motion: reduce)");
function subscribe(changed: () => void) {
  const q = quiet();
  listeners.add(changed);
  q.addEventListener("change", changed);
  return () => {
    listeners.delete(changed);
    q.removeEventListener("change", changed);
  };
}
function moving(): boolean {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(KEY);
  } catch {
    /* blocked storage: follow the device */
  }
  return saved ? saved === "on" : !quiet().matches;
}
let override: boolean | null = null; // this visit's choice, also when storage is blocked
const read = () => override ?? moving();

export function useSkyMotion(): [boolean, () => void] {
  const on = useSyncExternalStore(subscribe, read, () => true);
  const toggle = () => {
    override = !read();
    try {
      localStorage.setItem(KEY, override ? "on" : "off");
    } catch {
      /* only for this visit */
    }
    listeners.forEach((changed) => changed());
  };
  return [on, toggle];
}

export function ClimateSky({ scene, motion, stage }: { scene: SkyScene | null; motion: boolean; stage: RefObject<HTMLElement | null> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<SkyEngine | null>(null);
  const latest = useRef({ scene, motion });
  useEffect(() => {
    latest.current = { scene, motion };
    if (scene) engine.current?.set(scene);
    engine.current?.play(motion);
  }, [scene, motion]);

  // The drawing code is fetched once there is weather to show, so it never delays the forecast.
  const ready = scene !== null;
  useEffect(() => {
    if (!ready) return;
    let gone = false;
    import("@/lib/climate/sky-engine")
      .then(({ createSky }) => {
        if (gone || !canvas.current) return;
        engine.current = createSky(canvas.current, () => [...(stage.current?.querySelectorAll("[data-ledge]") ?? [])]);
        if (latest.current.scene) engine.current.set(latest.current.scene);
        engine.current.play(latest.current.motion);
      })
      .catch(() => {
        /* the coloured sky and the forecast still work without the drawing */
      });
    return () => {
      gone = true;
      engine.current?.destroy();
      engine.current = null;
    };
  }, [ready, stage]);

  const colours = scene?.colours;
  return (
    <div
      className="clim-sky"
      aria-hidden="true"
      style={colours ? ({ "--sky-a": colours[0], "--sky-b": colours[1], "--sky-c": colours[2] } as CSSProperties) : undefined}
    >
      <canvas ref={canvas} />
    </div>
  );
}
