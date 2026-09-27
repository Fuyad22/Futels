"use client";

import { useEffect, useRef } from "react";

const STREAK_COLORS = ["#c97a22", "#5c7c6e", "#e1512b", "#e2a253"];

type Streak = { angle: number; r: number; speed: number; len: number; color: string };
type Dust = { x: number; y: number; speed: number; alpha: number };

// A light "liftoff" field: brand-colored streaks drifting outward from the
// center plus fine dust rising slowly. Pauses off-screen, draws a single
// still frame for reduced motion.
export function Particles({ tone = "light" }: { tone?: "light" | "dark" }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dustRgb = tone === "dark" ? "255, 255, 255" : "17, 17, 17";
    let width = 0;
    let height = 0;
    let frame = 0;
    let running = false;
    let inView = false;
    let streaks: Streak[] = [];
    let dust: Dust[] = [];
    let pointerX = 0;
    let pointerY = 0;
    let offsetX = 0;
    let offsetY = 0;

    const reach = () => Math.hypot(width, height) * 0.55;
    const makeStreak = (r = 30 + Math.random() * reach()): Streak => ({
      angle: Math.random() * Math.PI * 2,
      r,
      speed: 0.12 + Math.random() * 0.4,
      len: 5 + Math.random() * 5,
      color: STREAK_COLORS[Math.floor(Math.random() * STREAK_COLORS.length)],
    });

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      offsetX += (pointerX * 22 - offsetX) * 0.05;
      offsetY += (pointerY * 14 - offsetY) * 0.05;
      const cx = width * 0.5 + offsetX;
      const cy = height * 0.46 + offsetY;
      const maxR = reach();

      for (const d of dust) {
        ctx.fillStyle = `rgba(${dustRgb}, ${d.alpha})`;
        ctx.fillRect(d.x, d.y, 1.3, 1.3);
      }

      ctx.lineCap = "round";
      ctx.lineWidth = 2;
      for (const s of streaks) {
        const fadeIn = Math.min(1, Math.max(0, (s.r - 70) / 150));
        const fadeOut = 1 - Math.max(0, (s.r / maxR - 0.7) / 0.3);
        const alpha = fadeIn * fadeOut;
        if (alpha <= 0.01) continue;
        const cos = Math.cos(s.angle);
        const sin = Math.sin(s.angle);
        const x = cx + cos * s.r;
        const y = cy + sin * s.r * 0.8;
        ctx.globalAlpha = alpha * 0.8;
        ctx.strokeStyle = s.color;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + cos * s.len, y + sin * s.len * 0.8);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    const step = () => {
      const maxR = reach();
      for (const d of dust) {
        d.y -= d.speed;
        if (d.y < -2) {
          d.y = height + 2;
          d.x = Math.random() * width;
        }
      }
      for (const s of streaks) {
        s.r += s.speed * (1 + s.r / maxR);
        if (s.r > maxR) Object.assign(s, makeStreak(20 + Math.random() * 40));
      }
      draw();
      frame = requestAnimationFrame(step);
    };

    const start = () => {
      if (running || reduceMotion || !inView || document.hidden) return;
      running = true;
      frame = requestAnimationFrame(step);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(frame);
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const area = width * height;
      streaks = Array.from({ length: Math.round(Math.min(110, area / 9000)) }, () => makeStreak());
      dust = Array.from({ length: Math.round(Math.min(320, area / 3500)) }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        speed: 0.05 + Math.random() * 0.18,
        alpha: 0.12 + Math.random() * 0.3,
      }));
      draw();
    };

    const onPointerMove = (event: PointerEvent) => {
      pointerX = (event.clientX / window.innerWidth) * 2 - 1;
      pointerY = (event.clientY / window.innerHeight) * 2 - 1;
    };
    const onVisibility = () => (document.hidden ? stop() : start());

    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    const viewObserver = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView) start();
      else stop();
    });
    viewObserver.observe(canvas);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stop();
      resizeObserver.disconnect();
      viewObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [tone]);

  return <canvas ref={canvasRef} className="particles" aria-hidden="true" />;
}
