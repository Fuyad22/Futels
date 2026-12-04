// Enhanced Futels logo: same three-block F geometry and colours as src/components/logo.tsx,
// with a soft same-hue gradient per block and a light tinted shadow (the app icons' finish).
// Wordmark paths are reused from the kit's futels-logo.svg. Output: brand/logo-enhanced/.
// From the repo root:  node brand/scripts/render_logo_enhanced.mjs
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";

const brand = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(brand, "logo-enhanced");
mkdirSync(join(out, "svg"), { recursive: true });
mkdirSync(join(out, "png"), { recursive: true });
const chrome = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(existsSync);

const kit = readFileSync(join(brand, "Futels-Logo-Kit", "svg", "futels-logo.svg"), "utf8");
const wordPath = kit.match(/<path d="([^"]+)"/)[1];

// Mark on the 52x56 grid (logo.tsx). [light, base, deep] per block.
const BLOCKS = [
  { x: 0, y: 0, w: 17, h: 56, c: ["#D98B31", "#C97A22", "#B4691A"] },
  { x: 21, y: 0, w: 31, h: 17, c: ["#EA6139", "#E1512B", "#CC4220"] },
  { x: 21, y: 21, w: 21, h: 17, c: ["#719485", "#5C7C6E", "#4E6B5E"] },
];
const SAGE_DARK = ["#8DB3A2", "#76998A", "#64877A"]; // brighter sage for dark backgrounds

// p = unique id prefix; dark = dark background; mono = single colour (no effects)
function mark(p, { dark = false, mono = null } = {}) {
  if (mono) return BLOCKS.map(b => `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="6.5" fill="${mono}"/>`).join("");
  const defs = BLOCKS.map((b, i) => {
    const c = dark && i === 2 ? SAGE_DARK : b.c;
    return `<linearGradient id="${p}g${i}" gradientUnits="userSpaceOnUse" x1="${b.x}" y1="${b.y}" x2="${b.x + b.w}" y2="${b.y + b.h}">` +
      `<stop offset="0" stop-color="${c[0]}"/><stop offset=".5" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient>` +
      `<filter id="${p}s${i}" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="1" stdDeviation="1.1" flood-color="${c[2]}" flood-opacity="${dark ? 0 : 0.32}"/></filter>`;
  }).join("");
  const body = BLOCKS.map((b, i) =>
    `<g filter="url(#${p}s${i})"><rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="6.5" fill="url(#${p}g${i})"/></g>`).join("");
  return `<defs>${defs}</defs>${body}`;
}

// The kit lockup: mark 92 tall at origin, word path in kit coordinates. Scale 92/56.
const S = 92 / 56;
const lockup = (p, opts, text) =>
  `<g transform="scale(${S})">${mark(p, opts)}</g><path d="${wordPath}" fill="${text}"/>`;

const files = {
  "futels-logo": [`-6 -6 401 104`, 401 * 4, 104 * 4, lockup("a", {}, "#111111"), null],
  "futels-logo-white": [`-6 -6 401 104`, 401 * 4, 104 * 4, lockup("b", { dark: true }, "#FFFFFF"), "#0B0B0B"],
  "futels-mark": [`-4 -4 60 64`, 60 * 16, 64 * 16, mark("c"), null],
  "futels-mark-on-dark": [`-4 -4 60 64`, 60 * 16, 64 * 16, mark("d", { dark: true }), "#0B0B0B"],
};
// App icon: white tile with mark centred, 100 grid
const icon = (p, bg) => `<rect width="100" height="100" rx="${bg ? 22 : 0}" fill="${bg ?? "#fff"}"/><g transform="translate(31 29.6) scale(.73)">${mark(p, { dark: bg === "#111" })}</g>`;
files["futels-app-icon"] = [`0 0 100 100`, 1024, 1024, icon("e", null), null];
files["futels-app-icon-dark"] = [`0 0 100 100`, 1024, 1024, icon("f", "#111"), null];

for (const [name, [vb, w, h, inner, bg]] of Object.entries(files)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${w}" height="${h}"><title>Futels</title>${inner}</svg>`;
  writeFileSync(join(out, "svg", `${name}.svg`), svg);
  shoot(svg, w, h, join(out, "png", `${name}.png`), bg);
}

// 1080 profile picture with name, same layout as the app DPs
const dpFont = pathToFileURL(join(brand, "source", "GoogleSansFlex-variable.woff2")).href;
const K = 360 / 56; // mark 360px tall
const dp = `<!doctype html><html><head><style>@font-face{font-family:Flex;src:url("${dpFont}") format("woff2");font-weight:1 1000}
html,body{margin:0;width:1080px;height:1080px;background:#fff;overflow:hidden}
svg{position:absolute;left:${540 - 30 * K}px;top:${400 - 32 * K}px}
.n{position:absolute;left:0;right:0;top:680px;text-align:center;font:680 128px/1 Flex,sans-serif;letter-spacing:-.03em;color:#111}</style></head>
<body><svg viewBox="-4 -4 60 64" width="${60 * K}" height="${64 * K}">${mark("g")}</svg><svg viewBox="118 8 273 78" width="${273 * 1.55}" height="${78 * 1.55}" style="left:${540 - 273 * 1.55 / 2}px;top:690px"><path d="${wordPath}" fill="#111"/></svg></body></html>`;
shootHtml(dp, 1080, 1080, join(out, "png", "futels-profile-picture-1080.png"));

// Before / after + small-size sheet
const old = (p) => BLOCKS.map(b => `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="6.5" fill="${b.c[1]}"/>`).join("");
const sizes = [32, 64, 128];
const row = (fn, dark) => sizes.map((s, k) => `<svg viewBox="-2 -2 56 60" width="${s}" height="${s * 60 / 56}">${fn(`${dark ? "D" : "L"}${k}`, dark)}</svg>`).join("");
const sheet = `<!doctype html><html><head><style>@font-face{font-family:Flex;src:url("${dpFont}") format("woff2");font-weight:1 1000}
body{margin:0;width:1600px;height:900px;background:#F3F2EE;font:500 22px Flex,sans-serif;color:#555;display:grid;grid-template-columns:1fr 1fr;gap:24px;padding:40px;box-sizing:border-box}
.c{border-radius:24px;padding:32px;display:flex;flex-direction:column;gap:22px}.w{background:#fff}.k{background:#0B0B0B;color:#999}
.r{display:flex;align-items:flex-end;gap:36px}h2{margin:0;font-size:22px;font-weight:600}</style></head><body>
<div class="c w"><h2>Before</h2><div class="r">${row(old, false)}</div></div>
<div class="c w"><h2 style="color:#111">After</h2><div class="r">${row((p) => mark(p), false)}</div></div>
<div class="c k"><h2>Before, on dark</h2><div class="r">${row(old, true)}</div></div>
<div class="c k"><h2 style="color:#fff">After, on dark (brighter sage)</h2><div class="r">${row((p) => mark(p, { dark: true }), true)}</div></div>
</body></html>`;
shootHtml(sheet, 1600, 900, join(out, "before-after.png"));

function shoot(svg, w, h, png, bg) {
  shootHtml(`<!doctype html><html><body style="margin:0;background:${bg ?? "transparent"}">${svg.replace(/width="\d+" height="\d+"/, `width="${w}" height="${h}"`).replace("<svg ", '<svg style="display:block" ')}</body></html>`, w, h, png, !bg);
}
function shootHtml(html, w, h, png, transparent = false) {
  const f = join(out, "_tmp.html");
  writeFileSync(f, html);
  execFileSync(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files",
    `--window-size=${w},${h}`, "--force-device-scale-factor=1", "--virtual-time-budget=3000",
    ...(transparent ? ["--default-background-color=00000000"] : []), `--screenshot=${png}`, pathToFileURL(f).href], { stdio: "ignore" });
}
