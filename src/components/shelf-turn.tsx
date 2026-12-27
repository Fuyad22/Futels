"use client";

import { useEffect } from "react";

/** How many pictures of the turn a strip has (brand/store-shelf/encode.py), without the still one the page already shows. */
const FRAMES = 8;

type Box = { still: HTMLImageElement; canvas?: HTMLCanvasElement; strip?: HTMLImageElement; at: number; to: number };

/**
 * On the Futels Store shelf, the box you point at turns to face you, and turns back when you leave. Only for a mouse or trackpad (or the
 * keyboard beside one): each box's pictures load when it is first pointed at, so a phone never downloads them. Renders nothing.
 */
export function ShelfTurn() {
  useEffect(() => {
    const shelf = document.querySelector<HTMLElement>(".fst-shelf");
    const able = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    if (!shelf || !able.matches) return;
    const boxes = new Map<Element, Box>();
    let frame = 0;
    let last = 0;

    const draw = (box: Box) => {
      const { canvas, strip, still } = box;
      if (!canvas || !strip) return;
      const picture = Math.round(box.at * FRAMES);
      canvas.hidden = picture === 0;
      still.style.visibility = picture === 0 ? "" : "hidden";
      if (picture === 0) return;
      const { width, height } = canvas;
      const pen = canvas.getContext("2d")!;
      pen.clearRect(0, 0, width, height);
      pen.drawImage(strip, (picture - 1) * width, 0, width, height, 0, 0, width, height);
    };

    const step = (now: number) => {
      const passed = Math.min(now - last, 50);
      last = now;
      let moving = false;
      for (const box of boxes.values()) {
        if (!box.strip || box.at === box.to) continue;
        box.at += (box.to - box.at) * (1 - Math.exp(-passed / 90)); // quick at first, then it settles
        if (Math.abs(box.to - box.at) < 0.02) box.at = box.to;
        else moving = true;
        draw(box);
      }
      frame = moving ? requestAnimationFrame(step) : 0;
    };
    const go = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(step);
    };

    const load = async (place: Element): Promise<Box | undefined> => {
      const still = place.querySelector<HTMLImageElement>(".fst-photo");
      if (!still) return;
      const box: Box = { still, at: 0, to: 0 };
      boxes.set(place, box);
      const strip = new Image();
      strip.src = still.src.replace(/-\d+\.webp$/, "-turn.webp");
      try {
        await strip.decode();
      } catch {
        return; // no pictures of the turn: the box stands still
      }
      const canvas = document.createElement("canvas");
      canvas.className = "fst-photo fst-turn";
      canvas.width = strip.naturalWidth / FRAMES;
      canvas.height = strip.naturalHeight;
      canvas.hidden = true;
      canvas.setAttribute("aria-hidden", "true");
      still.after(canvas);
      Object.assign(box, { strip, canvas });
      go();
    };

    const aim = (event: Event, to: number) => {
      const place = (event.target as Element).closest(".fst-place");
      const next = (event as PointerEvent | FocusEvent).relatedTarget;
      if (!place || (next instanceof Node && place.contains(next))) return; // still at the same box
      if (!boxes.has(place)) void load(place);
      const box = boxes.get(place);
      if (box) box.to = to;
      go();
    };
    const near = (event: Event) => aim(event, 1);
    const away = (event: Event) => aim(event, 0);

    shelf.addEventListener("pointerover", near);
    shelf.addEventListener("pointerout", away);
    shelf.addEventListener("focusin", near);
    shelf.addEventListener("focusout", away);
    return () => {
      shelf.removeEventListener("pointerover", near);
      shelf.removeEventListener("pointerout", away);
      shelf.removeEventListener("focusin", near);
      shelf.removeEventListener("focusout", away);
      cancelAnimationFrame(frame);
      for (const { still, canvas } of boxes.values()) {
        still.style.visibility = "";
        canvas?.remove();
      }
    };
  }, []);
  return null;
}
