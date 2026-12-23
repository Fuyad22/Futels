// Draws the moving sky behind Futels Climate on one canvas: sun, moon, stars, clouds, fog, rain, lightning, wind.
// Loaded only after the forecast, with no library. To stay light it
//  - stops when the sky is off screen or the tab is hidden, and draws a single still picture when motion is off;
//  - draws soft shapes once into small pictures and only moves those;
//  - drops to fewer shapes by itself when the device can't keep up.

import type { Phase, SkyScene } from "@/lib/climate/sky";

type Layers = { sun: number; moon: number; stars: number; cloud: number; fog: number; rain: number; wind: number; bolt: number };
type Drop = { x: number; y: number; z: number };
type Splash = { x: number; y: number; t: number };
type Ledge = { left: number; right: number; top: number };
export type SkyEngine = { set: (scene: SkyScene) => void; play: (on: boolean) => void; destroy: () => void };

const NONE: Layers = { sun: 0, moon: 0, stars: 0, cloud: 0, fog: 0, rain: 0, wind: 0, bolt: 0 };
const WEATHER: Record<SkyScene["condition"], Partial<Layers>> = {
  clear: { sun: 1, moon: 1, stars: 1, cloud: 0.14 },
  partly: { sun: 0.95, moon: 0.9, stars: 0.65, cloud: 0.6 },
  cloudy: { cloud: 1 },
  fog: { fog: 1, cloud: 0.25 },
  lightrain: { cloud: 0.8, rain: 0.28 },
  rain: { cloud: 1, rain: 0.6 },
  heavyrain: { cloud: 1, rain: 1 },
  thunder: { cloud: 1, rain: 0.85, bolt: 1 },
};

function layersOf(scene: SkyScene): Layers {
  const l = { ...NONE, ...WEATHER[scene.condition] };
  if (scene.phase === "night") l.sun = 0;
  else l.moon = 0;
  l.stars *= scene.phase === "night" ? 1 : scene.phase === "dusk" ? 0.2 : 0;
  if (!l.rain) l.wind = Math.max(0, Math.min(1, (scene.wind - 22) / 20)); // in rain, the slant shows it
  return l;
}

const cloudTint = (scene: SkyScene) =>
  scene.phase === "night" ? "120,140,185" : scene.phase === "dusk" ? "255,205,190" : WEATHER[scene.condition].rain ? "170,188,206" : "255,255,255";

// The same sky on every visit (and in screenshots): a small fixed random sequence.
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

function picture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  return c;
}

/** A soft round blob, squashed to `sy` of its height. */
function blob(g: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, alpha: number, sy = 1) {
  g.save();
  g.translate(x, y);
  g.scale(1, sy);
  const fill = g.createRadialGradient(0, 0, 0, 0, 0, r);
  fill.addColorStop(0, `rgba(${rgb},${alpha})`);
  fill.addColorStop(0.55, `rgba(${rgb},${alpha * 0.55})`);
  fill.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = fill;
  g.fillRect(-r, -r, r * 2, r * 2);
  g.restore();
}

/** A puff of cloud: almost solid in the middle, with a soft rim. */
function puff(g: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, alpha: number) {
  const fill = g.createRadialGradient(x, y - r * 0.2, r * 0.1, x, y, r);
  fill.addColorStop(0, `rgba(${rgb},${alpha})`);
  fill.addColorStop(0.5, `rgba(${rgb},${alpha * 0.7})`);
  fill.addColorStop(0.8, `rgba(${rgb},${alpha * 0.18})`);
  fill.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = fill;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

// Each cloud: puffs as [x, y, radius]; small ones at the ends, big ones heaped in the middle.
const PUFFS: [number, number, number][][] = [
  [[70, 136, 34], [112, 118, 46], [168, 92, 62], [232, 78, 70], [292, 106, 54], [340, 130, 38], [150, 132, 48], [214, 130, 54], [272, 134, 44]],
  [[60, 140, 28], [100, 122, 40], [146, 110, 48], [198, 116, 46], [250, 88, 64], [308, 104, 52], [356, 134, 36], [176, 138, 40], [290, 136, 44], [236, 134, 48]],
  [[84, 132, 40], [136, 100, 58], [190, 112, 50], [238, 124, 44], [286, 116, 46], [334, 136, 32], [120, 136, 44], [180, 136, 46], [250, 140, 38]],
];
const cloudPictures = (rgb: string) =>
  PUFFS.map((puffs) =>
    picture(420, 190, (g) => {
      for (const [x, y, r] of puffs) puff(g, x, y, r, rgb, 0.5);
      // The underside fades out, so the cloud floats.
      g.globalCompositeOperation = "destination-out";
      const under = g.createLinearGradient(0, 96, 0, 182);
      under.addColorStop(0, "rgba(0,0,0,0)");
      under.addColorStop(1, "rgba(0,0,0,1)");
      g.fillStyle = under;
      g.fillRect(0, 96, 420, 94);
    }),
  );

const fogPicture = () => picture(700, 160, (g) => { blob(g, 350, 80, 340, "232,238,242", 0.5, 0.22); });

const sunPicture = (warm: boolean) =>
  picture(640, 640, (g) => {
    const rgb = warm ? "255,170,110" : "255,226,150";
    blob(g, 320, 320, 320, rgb, 0.42);
    blob(g, 320, 320, 120, warm ? "255,190,130" : "255,240,200", 0.75);
    g.fillStyle = warm ? "#ffd2a1" : "#fff3cf";
    g.beginPath();
    g.arc(320, 320, 44, 0, Math.PI * 2);
    g.fill();
  });

/** Wide, soft beams that turn slowly; older browsers without conic gradients just show the glow. */
const rayPicture = () =>
  picture(640, 640, (g) => {
    if (!g.createConicGradient) return;
    const beams = g.createConicGradient(0, 320, 320);
    const strength = [0.3, 0.16, 0.26, 0.12, 0.3, 0.18, 0.24];
    strength.forEach((a, i) => {
      beams.addColorStop(i / 7, "rgba(255,238,196,0)");
      beams.addColorStop((i + 0.5) / 7, `rgba(255,238,196,${a})`);
    });
    beams.addColorStop(1, "rgba(255,238,196,0)");
    g.fillStyle = beams;
    g.fillRect(0, 0, 640, 640);
    g.globalCompositeOperation = "destination-in";
    const fade = g.createRadialGradient(320, 320, 40, 320, 320, 320);
    fade.addColorStop(0, "rgba(0,0,0,1)");
    fade.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = fade;
    g.fillRect(0, 0, 640, 640);
  });

const moonPicture = () =>
  picture(360, 360, (g) => {
    blob(g, 180, 180, 180, "190,205,255", 0.3);
    const fill = g.createRadialGradient(164, 162, 4, 180, 180, 46);
    fill.addColorStop(0, "#ffffff");
    fill.addColorStop(1, "#cfd8ee");
    g.fillStyle = fill;
    g.beginPath();
    g.arc(180, 180, 40, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "rgba(150,165,200,0.35)";
    for (const [x, y, r] of [[168, 170, 8], [194, 186, 6], [178, 200, 5], [198, 164, 4]]) {
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
  });

/** `ledges`: the panels in front of the sky; rain lands on their top edges. */
export function createSky(canvas: HTMLCanvasElement, ledges: () => Element[]): SkyEngine {
  const g = canvas.getContext("2d")!;
  const rnd = seeded(20261215);
  let w = 0, h = 0, ratio = 1;
  let shelf: Ledge[] = [];
  let scene: SkyScene | null = null;
  const now: Layers = { ...NONE };
  let goal: Layers = { ...NONE };
  let playing = false, visible = true, frame = 0, last = 0, clock = 0;
  let quality = 1, slow = 0, counted = 0;
  let wind = 8;
  let bolt: { points: [number, number][]; t: number } | null = null;
  let nextBolt = 2.5;

  // Pictures are made the first time they are needed.
  const made = new Map<string, HTMLCanvasElement | HTMLCanvasElement[]>();
  const get = <T extends HTMLCanvasElement | HTMLCanvasElement[]>(key: string, make: () => T): T => {
    if (!made.has(key)) made.set(key, make());
    return made.get(key) as T;
  };

  const stars = Array.from({ length: 110 }, () => ({ x: rnd(), y: rnd() ** 1.4, r: 0.5 + rnd() * 1.1, p: rnd() * 6.3, s: 0.6 + rnd() * 1.6 }));
  const clouds = Array.from({ length: 8 }, (_, i) => ({ x: (i * 0.37 + rnd() * 0.12) % 1, y: rnd(), z: 0.45 + rnd() * 0.75, k: i % 3 }));
  const fogs = Array.from({ length: 7 }, (_, i) => ({ x: rnd(), y: 0.12 + (i / 7) * 0.85, z: 0.7 + rnd() * 0.9, d: i % 2 ? 1 : -1 }));
  const drops: Drop[] = Array.from({ length: 420 }, () => ({ x: rnd(), y: rnd(), z: rnd() }));
  const gusts = Array.from({ length: 5 }, (_, i) => ({ x: rnd() * 1.4, y: 0.15 + i * 0.16, s: 0.8 + rnd() * 0.6 }));
  let splashes: Splash[] = [];
  let tint = "255,255,255", oldTint = tint, tintAge = 1;

  function measure() {
    const box = canvas.getBoundingClientRect();
    w = box.width;
    h = box.height;
    if (!w || !h) return;
    // Soft shapes don't need a phone's full 3x sharpness.
    ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    shelf = ledges().map((el) => {
      const r = el.getBoundingClientRect();
      return { left: r.left - box.left + 10, right: r.right - box.left - 10, top: r.top - box.top };
    });
    if (!frame) draw(0);
  }

  function drawStars(a: number) {
    g.fillStyle = "#fff";
    for (const s of stars) {
      g.globalAlpha = a * (0.45 + 0.45 * Math.sin(clock * s.s + s.p));
      g.beginPath();
      g.arc(s.x * w, s.y * h * 0.85, s.r, 0, Math.PI * 2);
      g.fill();
    }
  }

  function drawLight(phase: Phase) {
    const narrow = w < 640;
    const x = w * 0.82; // on a phone, under the stop button: a union's name and its upazila fill the lines beside it
    if (now.sun > 0.01) {
      const up = Math.max(0, Math.min(1, (scene!.sun + 2) / 45));
      const y = narrow ? 128 - up * 12 : 180 - up * 70;
      const size = (narrow ? 420 : 640) * (1 + Math.sin(clock * 0.6) * 0.015);
      const warm = phase === "dusk";
      g.globalAlpha = now.sun;
      if (!warm) {
        g.save();
        g.translate(x, y);
        g.rotate(clock * 0.035);
        g.drawImage(get("rays", rayPicture), -size / 2, -size / 2, size, size);
        g.restore();
      }
      g.drawImage(get(warm ? "dusk" : "sun", () => sunPicture(warm)), x - size / 2, y - size / 2, size, size);
    }
    if (now.moon > 0.01) {
      const size = narrow ? 260 : 360;
      g.globalAlpha = now.moon;
      g.drawImage(get("moon", moonPicture), x - size / 2, (narrow ? 118 : 120) - size / 2, size, size);
    }
  }

  function drawClouds(rgb: string, a: number) {
    const pics = get(`cloud${rgb}`, () => cloudPictures(rgb));
    const count = Math.max(2, Math.round(clouds.length * now.cloud));
    const base = Math.min(1, w / 900) * 0.45 + 0.55;
    for (let i = 0; i < count; i++) {
      const c = clouds[i];
      const cw = 420 * c.z * base * 1.25, ch = 190 * c.z * base * 1.25;
      g.globalAlpha = a * Math.min(1, now.cloud + 0.25) * (0.3 + c.z * 0.32);
      g.drawImage(pics[c.k], c.x * (w + cw) - cw, c.y * h * 0.34 - ch * 0.28, cw, ch);
    }
  }

  function drawRain(dt: number) {
    const many = Math.min(drops.length, Math.round((w * h) / 1500 * now.rain * quality + 16));
    const slant = Math.max(-0.1, Math.min(0.55, wind / 70));
    g.lineCap = "round";
    for (const near of [false, true]) {
      g.globalAlpha = near ? 0.5 : 0.26;
      g.strokeStyle = "#dcebfa";
      g.lineWidth = near ? 1.5 : 1;
      g.beginPath();
      for (let i = 0; i < many; i++) {
        const d = drops[i];
        if (d.z > 0.55 !== near) continue;
        const speed = 620 + d.z * 520;
        const x = d.x * (w + h * 0.55) - h * 0.55, y = d.y * h;
        const ny = y + speed * dt, nx = x + speed * slant * dt;
        const on = shelf.find((s) => nx > s.left && nx < s.right && y <= s.top && ny > s.top);
        if (on || ny > h) {
          if (on && splashes.length < 34 && rnd() < 0.5) splashes.push({ x: nx, y: on.top, t: 0 });
          d.y = -rnd() * 0.12;
          d.x = rnd();
          continue;
        }
        d.y = ny / h;
        d.x = (nx + h * 0.55) / (w + h * 0.55);
        // Behind a panel there is nothing to see.
        if (shelf.some((s) => nx > s.left && nx < s.right && ny > s.top)) continue;
        const len = 9 + d.z * 15;
        g.moveTo(nx, ny);
        g.lineTo(nx - len * slant, ny - len);
      }
      g.stroke();
    }
    splashes = splashes.filter((s) => (s.t += dt) < 0.32);
    g.strokeStyle = "#eaf4ff";
    g.lineWidth = 1.2;
    for (const s of splashes) {
      const k = s.t / 0.32;
      g.globalAlpha = (1 - k) * 0.75;
      g.beginPath();
      // A flat little ring with two beads jumping off it.
      g.ellipse(s.x, s.y - 1.5, 1.5 + k * 7, 0.6 + k * 1.6, 0, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = "#eaf4ff";
      for (const side of [-1, 1]) {
        g.beginPath();
        g.arc(s.x + side * (1.5 + k * 6), s.y - 2 - Math.sin(k * Math.PI) * 8, 0.9, 0, Math.PI * 2);
        g.fill();
      }
    }
  }

  function drawFog(dt: number) {
    const pic = get("fog", fogPicture);
    for (const f of fogs) {
      f.x = (f.x + (f.d * dt * (0.012 + wind * 0.0006)) / f.z + 1) % 1;
      const fw = Math.max(700, w) * f.z * 1.1;
      g.globalAlpha = now.fog * 0.62;
      g.drawImage(pic, f.x * (w + fw) - fw, f.y * h - 90, fw, 180 * f.z);
    }
  }

  function drawWind(dt: number) {
    g.strokeStyle = "#fff";
    g.lineWidth = 1.4;
    g.lineCap = "round";
    for (const s of gusts) {
      s.x += dt * (0.22 + wind / 160) * s.s;
      if (s.x > 1.5) s.x = -0.1 - rnd() * 0.5;
      const len = w * 0.16, x = s.x * w, y = s.y * h * 0.8;
      g.globalAlpha = now.wind * 0.28 * Math.max(0, Math.sin(Math.min(1, Math.max(0, s.x / 1.2)) * Math.PI));
      g.beginPath();
      g.moveTo(x - len, y);
      g.bezierCurveTo(x - len * 0.6, y - 10, x - len * 0.35, y + 9, x, y - 2);
      g.stroke();
    }
  }

  function drawBolt(dt: number) {
    nextBolt -= dt;
    if (nextBolt <= 0 && playing) {
      // One soft flash every 6-13 seconds, far below what can trouble people who are sensitive to flashing light.
      nextBolt = 6 + rnd() * 7;
      let x = w * (0.45 + rnd() * 0.5), y = 0;
      const points: [number, number][] = [[x, y]];
      while (y < h * 0.6) {
        y += 16 + rnd() * 22;
        x += (rnd() - 0.5) * 42;
        points.push([x, y]);
      }
      bolt = { points, t: 0 };
    }
    if (!bolt) return;
    bolt.t += dt;
    const k = 1 - bolt.t / 0.55;
    if (k <= 0) {
      bolt = null;
      return;
    }
    g.globalAlpha = k * 0.16 * now.bolt;
    g.fillStyle = "#cdd6ff";
    g.fillRect(0, 0, w, h);
    for (const [width, alpha] of [[9, 0.14], [2.2, 0.9]]) {
      g.globalAlpha = k * alpha * now.bolt;
      g.strokeStyle = "#eef1ff";
      g.lineWidth = width;
      g.lineJoin = "round";
      g.beginPath();
      bolt.points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.stroke();
    }
  }

  function draw(dt: number) {
    if (!scene || !w) return;
    clock += dt;
    const ease = dt ? 1 - Math.exp(-dt * 2.6) : 1; // a still picture goes straight to its weather
    for (const key of Object.keys(now) as (keyof Layers)[]) now[key] += (goal[key] - now[key]) * ease;
    wind += (scene.wind - wind) * ease;
    tintAge = dt ? Math.min(1, tintAge + dt * 1.2) : 1;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.clearRect(0, 0, w, h);
    if (now.stars > 0.01) drawStars(now.stars);
    drawLight(scene.phase);
    if (now.cloud > 0.01) {
      for (const c of clouds) c.x = (c.x + (dt * (0.004 + wind * 0.0007) * c.z)) % 1;
      if (tintAge < 1) drawClouds(oldTint, 1 - tintAge);
      drawClouds(tint, tintAge);
    }
    if (now.wind > 0.01) drawWind(dt);
    if (now.bolt > 0.01) drawBolt(dt);
    if (now.rain > 0.01) drawRain(dt);
    if (now.fog > 0.01) drawFog(dt);
    g.globalAlpha = 1;
  }

  function tick(t: number) {
    frame = requestAnimationFrame(tick);
    const gap = last ? t - last : 16;
    last = t;
    // Judge the device over a second at a time; after two slow seconds draw less.
    counted += gap;
    if (gap > 26 && gap < 200) slow += gap;
    if (counted > 1000) {
      if (slow > 500 && quality > 0.35) quality *= 0.7;
      counted = slow = 0;
    }
    draw(Math.min(gap, 50) / 1000);
  }

  function update() {
    const run = playing && visible && !document.hidden;
    if (run && !frame) {
      last = 0;
      frame = requestAnimationFrame(tick);
    } else if (!run && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  });
  seen.observe(canvas);
  const sized = new ResizeObserver(measure);
  sized.observe(canvas);
  for (const el of ledges()) sized.observe(el);
  document.addEventListener("visibilitychange", update);
  measure();

  return {
    set(next) {
      const colour = cloudTint(next);
      if (colour !== tint) {
        oldTint = tint;
        tint = colour;
        tintAge = scene ? 0 : 1;
      }
      scene = next;
      goal = layersOf(next);
      if (goal.bolt && !now.bolt) nextBolt = 1.6;
      if (!frame) draw(0);
    },
    play(on) {
      playing = on;
      update();
      if (!frame) draw(0);
    },
    destroy() {
      playing = false;
      update();
      seen.disconnect();
      sized.disconnect();
      document.removeEventListener("visibilitychange", update);
    },
  };
}
