// Renders the kit's SVGs to transparent PNGs with headless Chrome.
// Start Chrome first:  chrome --headless=new --remote-debugging-port=9333 --user-data-dir=<temp dir>
// Then, from the repo root:  node brand/scripts/render_pngs.mjs
import { mkdirSync, readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const kit = join(dirname(fileURLToPath(import.meta.url)), "..", "Futels-Logo-Kit");

// [source svg, output png, width (or { height })]
const jobs = [
  ["svg/futels-logo.svg", "png/futels-logo.png", 2400],
  ["svg/futels-logo-white.svg", "png/futels-logo-white.png", 2400],
  ["svg/futels-logo-black.svg", "png/futels-logo-black.png", 2400],
  ["svg/futels-logo-mono-white.svg", "png/futels-logo-mono-white.png", 2400],
  ["svg/futels-logo-stacked.svg", "png/futels-logo-stacked.png", 1600],
  ["svg/futels-logo-stacked-white.svg", "png/futels-logo-stacked-white.png", 1600],
  ["svg/futels-logo-stacked-mono-white.svg", "png/futels-logo-stacked-mono-white.png", 1600],
  ["svg/futels-wordmark.svg", "png/futels-wordmark.png", 2000],
  ["svg/futels-wordmark-white.svg", "png/futels-wordmark-white.png", 2000],
  ["svg/futels-mark.svg", "png/futels-mark.png", { height: 1024 }],
  ["svg/futels-mark-black.svg", "png/futels-mark-black.png", { height: 1024 }],
  ["svg/futels-mark-white.svg", "png/futels-mark-white.png", { height: 1024 }],
  ["svg/futels-social-avatar.svg", "png/futels-social-avatar-1000.png", 1000],
  ["svg/futels-app-icon.svg", "app-icons/futels-app-icon-1024.png", 1024],
  ["svg/futels-app-icon.svg", "app-icons/futels-app-icon-512.png", 512],
  ["svg/futels-app-icon.svg", "app-icons/futels-app-icon-192.png", 192],
  ["svg/futels-app-icon.svg", "app-icons/futels-apple-touch-icon-180.png", 180],
  ["svg/futels-app-icon.svg", "app-icons/futels-favicon-32.png", 32],
  ["watermark/futels-watermark-white-text.svg", "watermark/futels-watermark-white-text.png", 3200],
  ["watermark/futels-watermark-all-white.svg", "watermark/futels-watermark-all-white.png", 3200],
  ["watermark/futels-watermark-mark-white.svg", "watermark/futels-watermark-mark-white.png", { height: 2000 }],
];

const created = await (await fetch("http://127.0.0.1:9333/json/new?about:blank", { method: "PUT" })).json();
const ws = new WebSocket(created.webSocketDebuggerUrl);
await new Promise((resolve) => ws.addEventListener("open", resolve, { once: true }));
let seq = 0;
const pending = new Map();
ws.addEventListener("message", (message) => {
  const data = JSON.parse(message.data);
  if (data.id && pending.has(data.id)) { pending.get(data.id)(data); pending.delete(data.id); }
});
const send = (method, params = {}) =>
  new Promise((resolve) => { const id = ++seq; pending.set(id, resolve); ws.send(JSON.stringify({ id, method, params })); });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

await send("Page.enable");
await send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
const page = join(kit, "_render.html");

for (const [source, output, size] of jobs) {
  const svg = readFileSync(join(kit, source), "utf8");
  const [, , vw, vh] = svg.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
  const width = typeof size === "number" ? size : Math.round((size.height * vw) / vh);
  const height = typeof size === "number" ? Math.round((size * vh) / vw) : size.height;
  writeFileSync(page, `<!doctype html><body style="margin:0;background:transparent"><img src="${pathToFileURL(join(kit, source)).href}" style="display:block;width:${width}px;height:${height}px">`);
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: pathToFileURL(page).href });
  await sleep(450);
  const shot = await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width, height, scale: 1 } });
  mkdirSync(dirname(join(kit, output)), { recursive: true });
  writeFileSync(join(kit, output), Buffer.from(shot.result.data, "base64"));
  console.log("png", output, `${width}x${height}`);
}

unlinkSync(page);
ws.close();
await fetch(`http://127.0.0.1:9333/json/close/${created.id}`).catch(() => {});
process.exit(0);
