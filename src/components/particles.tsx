"use client";

import { useEffect, useRef } from "react";

const COLORS = ["#c97a22", "#5c7c6e", "#e1512b", "#e2a253"];
const IGNORE_CLICKS = "a, button, input, textarea, select, label, summary";

type Mote = { x: number; y: number; vx: number; vy: number; z: number; color: string; age: number };
type Dust = { x: number; y: number; z: number; speed: number; alpha: number };
type Wave = { x: number; y: number; r: number; strength: number; ring: boolean };

const smooth = (t: number) => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

// Interactive "liftoff" field. Brand-colored dashes spiral out of the center
// on a slow vortex and stretch with their speed; the pointer carves a swirling
// well through them and a click sends a shockwave. With no pointer around, a
// ghost well wanders the field so it never sits still. Pauses off-screen and
// draws a single still frame for reduced motion.
export function Particles({ tone = "light" }: { tone?: "light" | "dark" }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    // The dashes are decoration, so they start once the page has loaded and the browser is idle (starting at once competes
    // with hydration and delays the first usable screen on phones), and only when their block comes near the screen: they
    // sit at the end of a page, and measuring them before that would lay out everything above.
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    let idleHandle = 0;
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      cleanup = setup();
    }, { rootMargin: "400px 0px" });
    const begin = () => {
      const run = () => {
        if (!cancelled && canvasRef.current) near.observe(canvasRef.current);
      };
      if ("requestIdleCallback" in window) idleHandle = window.requestIdleCallback(run, { timeout: 1500 });
      else idleHandle = setTimeout(run, 400) as unknown as number;
    };
    const setup = (): (() => void) | undefined => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const host = canvas?.parentElement;
    if (!canvas || !ctx || !host) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Phones and tablets get fewer, lower-resolution dashes at about 30 fps, so scrolling
    // and taps stay quick on modest hardware.
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const inkRgb = tone === "dark" ? "255, 255, 255" : "17, 17, 17";
    const baseAlpha = tone === "dark" ? 0.9 : 0.85;

    let width = 0;
    let height = 0;
    let maxR = 0;
    const motes: Mote[] = [];
    const dust: Dust[] = [];
    let waves: Wave[] = [];
    let frame = 0;
    let running = false;
    let inView = false;
    let last = 0;
    let clock = 0;
    let nextPulse = 2600;
    let clientX = 0;
    let clientY = 0;
    let lastPointer = -Infinity;
    let wellX = 0;
    let wellY = 0;
    let wellPower = 0.5;
    let shiftX = 0;
    let shiftY = 0;

    const centerX = () => width * 0.5 + shiftX;
    const centerY = () => height * 0.46 + shiftY;

    // Resting velocity: drift outward (faster further out) while orbiting the center.
    const flow = (x: number, y: number, z: number) => {
      const dx = x - centerX();
      const dy = (y - centerY()) / 0.8;
      const r = Math.hypot(dx, dy) || 1;
      const t = Math.min(1, r / maxR);
      const out = (0.25 + t * 1.1) * z;
      const swirl = (1 - t * 0.6) * z;
      return { r, vx: (dx * out - dy * swirl) / r, vy: ((dy * out + dx * swirl) / r) * 0.8 };
    };

    const place = (m: Mote, fresh: boolean) => {
      const angle = Math.random() * Math.PI * 2;
      const r = fresh ? 20 + Math.random() * 60 : 20 + Math.random() * maxR;
      m.x = centerX() + Math.cos(angle) * r;
      m.y = centerY() + Math.sin(angle) * r * 0.8;
      const f = flow(m.x, m.y, m.z);
      m.vx = fresh ? 0 : f.vx;
      m.vy = fresh ? 0 : f.vy;
      if (fresh) m.age = 0;
    };

    const makeMote = (): Mote => {
      const m: Mote = {
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        z: 0.35 + Math.random() * 0.65,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        age: reduceMotion ? 60 : 0,
      };
      place(m, false);
      return m;
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const cx = centerX();
      const cy = centerY();
      // Keep the headline readable: dashes dim inside an ellipse around the copy.
      const quietRx = Math.min(width * 0.36, 480);
      const quietRy = Math.min(height * 0.2, 150);

      ctx.fillStyle = `rgb(${inkRgb})`;
      for (const d of dust) {
        ctx.globalAlpha = d.alpha;
        ctx.fillRect(d.x + shiftX * d.z * 0.6, d.y + shiftY * d.z * 0.6, 1.3, 1.3);
      }

      ctx.lineCap = "round";
      for (const m of motes) {
        const r = Math.hypot(m.x - cx, (m.y - cy) / 0.8);
        const quiet = Math.hypot((m.x - width * 0.5) / quietRx, (m.y - height * 0.46) / quietRy);
        const alpha =
          smooth(m.age / 45) *
          smooth((r - 50) / 130) *
          (1 - smooth((r / maxR - 0.72) / 0.28)) *
          (0.4 + 0.6 * m.z) *
          (0.28 + 0.72 * smooth((quiet - 0.45) / 0.65));
        if (alpha < 0.02) continue;
        const speed = Math.hypot(m.vx, m.vy) || 0.001;
        const len = Math.min(24, (3 + speed * 2.4) * (0.55 + m.z * 0.6));
        ctx.globalAlpha = alpha * baseAlpha;
        ctx.strokeStyle = m.color;
        ctx.lineWidth = 0.9 + m.z * 1.5;
        ctx.beginPath();
        ctx.moveTo(m.x - (m.vx / speed) * len, m.y - (m.vy / speed) * len);
        ctx.lineTo(m.x, m.y);
        ctx.stroke();
      }

      ctx.strokeStyle = `rgb(${inkRgb})`;
      ctx.lineWidth = 1;
      for (const w of waves) {
        if (!w.ring) continue;
        ctx.globalAlpha = Math.min(1, w.strength) * 0.16;
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    const step = (now: number) => {
      if (coarse && now - last < 30) {
        frame = requestAnimationFrame(step);
        return;
      }
      const dt = Math.min(3, Math.max(0.25, (now - last) / 16.667));
      last = now;
      clock += dt * 16.667;

      // The well follows the pointer while it's over the field, otherwise a
      // slow Lissajous ghost path at half strength.
      // Measuring the canvas forces a layout, so only do it while the pointer is active.
      let px = 0;
      let py = 0;
      let live = false;
      if (now - lastPointer < 2600) {
        const rect = canvas.getBoundingClientRect();
        px = clientX - rect.left;
        py = clientY - rect.top;
        live = px > -40 && py > -40 && px < width + 40 && py < height + 40;
      }
      const targetX = live ? px : width * (0.5 + Math.sin(clock * 0.00021) * 0.32);
      const targetY = live ? py : height * (0.48 + Math.sin(clock * 0.00033 + 1.3) * 0.3);
      wellX += (targetX - wellX) * Math.min(1, 0.1 * dt);
      wellY += (targetY - wellY) * Math.min(1, 0.1 * dt);
      wellPower += ((live ? 1 : 0.5) - wellPower) * Math.min(1, 0.05 * dt);
      shiftX += ((wellX / width - 0.5) * 36 - shiftX) * Math.min(1, 0.04 * dt);
      shiftY += ((wellY / height - 0.5) * 22 - shiftY) * Math.min(1, 0.04 * dt);

      if (clock > nextPulse) {
        nextPulse = clock + 6500;
        waves.push({ x: centerX(), y: centerY(), r: 30, strength: 0.32, ring: false });
      }
      for (const w of waves) {
        w.r += 6.5 * dt;
        w.strength *= Math.pow(0.975, dt);
      }
      waves = waves.filter((w) => w.strength > 0.03 && w.r < maxR * 1.6);

      const wellR = Math.max(110, Math.min(190, width * 0.16));
      for (const m of motes) {
        const f = flow(m.x, m.y, m.z);
        let ax = (f.vx - m.vx) * 0.05;
        let ay = (f.vy - m.vy) * 0.05;

        const wx = m.x - wellX;
        const wy = m.y - wellY;
        const wd = Math.hypot(wx, wy);
        if (wd < wellR && wd > 0.5) {
          const k = 1 - wd / wellR;
          const push = k * k * 0.55 * wellPower;
          const spin = k * 0.42 * wellPower;
          ax += (wx * push - wy * spin) / wd;
          ay += (wy * push + wx * spin) / wd;
        }

        for (const w of waves) {
          const ox = m.x - w.x;
          const oy = m.y - w.y;
          const od = Math.hypot(ox, oy) || 1;
          const band = 1 - Math.abs(od - w.r) / 70;
          if (band > 0) {
            ax += (ox / od) * band * w.strength;
            ay += (oy / od) * band * w.strength;
          }
        }

        m.vx += ax * dt;
        m.vy += ay * dt;
        const speed = Math.hypot(m.vx, m.vy);
        if (speed > 12) {
          m.vx *= 12 / speed;
          m.vy *= 12 / speed;
        }
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.age += dt;
        if (f.r > maxR || m.x < -30 || m.y < -30 || m.x > width + 30 || m.y > height + 30) {
          place(m, true);
        }
      }

      for (const d of dust) {
        d.y -= d.speed * dt;
        if (d.y < -2) {
          d.y = height + 2;
          d.x = Math.random() * width;
        }
      }

      draw();
      frame = requestAnimationFrame(step);
    };

    const start = () => {
      if (running || reduceMotion || !inView || document.hidden) return;
      running = true;
      last = performance.now();
      frame = requestAnimationFrame(step);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(frame);
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2);
      const scaleX = width ? rect.width / width : 1;
      const scaleY = height ? rect.height / height : 1;
      const first = width === 0;
      width = rect.width;
      height = rect.height;
      maxR = Math.hypot(width, height) * 0.55;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Keep existing motes where they are (scaled) so a resize never flashes.
      for (const m of motes) {
        m.x *= scaleX;
        m.y *= scaleY;
      }
      for (const d of dust) {
        d.x *= scaleX;
        d.y *= scaleY;
      }
      if (first) {
        wellX = width * 0.5;
        wellY = height * 0.48;
      }

      const area = width * height;
      const moteCount = coarse
        ? Math.round(Math.max(50, Math.min(120, area / 6000)))
        : Math.round(Math.max(80, Math.min(280, area / 4200)));
      const dustCount = Math.round(coarse ? Math.min(90, area / 7000) : Math.min(260, area / 4000));
      while (motes.length < moteCount) motes.push(makeMote());
      motes.length = moteCount;
      while (dust.length < dustCount) {
        dust.push({
          x: Math.random() * width,
          y: Math.random() * height,
          z: Math.random(),
          speed: 0.05 + Math.random() * 0.18,
          alpha: 0.1 + Math.random() * 0.26,
        });
      }
      dust.length = dustCount;
      draw();
    };

    const onPointerMove = (event: PointerEvent) => {
      clientX = event.clientX;
      clientY = event.clientY;
      lastPointer = performance.now();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Element && event.target.closest(IGNORE_CLICKS)) return;
      onPointerMove(event);
      const rect = canvas.getBoundingClientRect();
      waves.push({
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
        r: 10,
        strength: 1.1,
        ring: true,
      });
      if (waves.length > 6) waves.shift();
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
    if (!reduceMotion) host.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stop();
      resizeObserver.disconnect();
      viewObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      host.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("visibilitychange", onVisibility);
    };
    };

    if (document.readyState === "complete") begin();
    else window.addEventListener("load", begin, { once: true });
    return () => {
      cancelled = true;
      window.removeEventListener("load", begin);
      if ("cancelIdleCallback" in window) window.cancelIdleCallback(idleHandle);
      clearTimeout(idleHandle);
      near.disconnect();
      cleanup?.();
    };
  }, [tone]);

  return <canvas ref={canvasRef} className="particles" aria-hidden="true" />;
}
