// Browser tests for futels.com: opens every page like a visitor would and checks it works.
//
//   npm run build && npm run test:e2e              (starts its own server on :3299)
//   npm run test:e2e -- --base https://www.futels.com --read-only   (the live site, no form posts)
//
// Needs Google Chrome. The local server runs with the database and email switched OFF and
// Formspree intercepted inside the browser, so nothing here saves data or sends a message.
//
// Checks, for every page in the sitemap (plus login, sign-up, 404 and redirects):
//   - answers 200, has a title, one canonical link, at least one h1, a lang attribute
//   - no JavaScript errors or failed requests, at computer (1280px) and phone (390px) widths
//   - nothing wider than the screen on a phone, every image has alt text
//   - every link to another page of the site works
// and these journeys: top-bar menus, phone menu, language switch, the Bangla hint line,
// the contact form (Bangla validation message, Formspree copy from the browser), the places API.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i === -1 ? fallback : args[i + 1];
};
const READ_ONLY = args.includes("--read-only");
// --pages-only: just the page checks (no futels.com journeys), e.g. for the Education and AI apps:
//   npm run test:e2e -- --base https://www.futels.com/futels-education --read-only --pages-only
const PAGES_ONLY = args.includes("--pages-only");
const PORT = 3299;
const CDP_PORT = 9343;
let BASE = opt("--base", "");
let ORIGIN = "";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- results ----------
const failures = [];
let passed = 0;
function check(ok, what) {
  if (ok) passed++;
  else failures.push(what);
  return ok;
}
const log = (...a) => console.log(...a);

// ---------- processes ----------
const children = [];
function cleanup() {
  for (const child of children) {
    try {
      // Synchronous: an "exit" handler can't wait for anything, and an async taskkill never ran.
      if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
      else child.kill("SIGTERM");
    } catch {}
  }
}
process.on("exit", cleanup);
process.on("SIGINT", () => process.exit(130));

async function waitFor(url, ms = 60_000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      const r = await fetch(url, { redirect: "manual" });
      if (r.status < 500) return;
    } catch {}
    await sleep(500);
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function startServer() {
  if (!existsSync(".next/BUILD_ID")) throw new Error("No production build. Run `npm run build` first.");
  // Never test a server left over from an earlier run (it could be an older build).
  const busy = await fetch(`http://localhost:${PORT}/`).then(() => true, () => false);
  if (busy) throw new Error(`Port ${PORT} is already in use (a server left from an earlier run?). Stop it and try again.`);
  // Empty values switch the database, email and payments off (Next never overrides a variable
  // that is already set, even to ""), so the contact form can be posted without side effects.
  const env = { ...process.env, MONGODB_URI: "", RESEND_API_KEY: "", NOTIFY_EMAIL: "", STRIPE_SECRET_KEY: "", FORMSPREE_ENDPOINT: "http://127.0.0.1:9/never" };
  const child = spawn(process.platform === "win32" ? "npx.cmd" : "npx", ["next", "start", "-p", String(PORT)], { env, stdio: "ignore", shell: process.platform === "win32" });
  children.push(child);
  await waitFor(`http://localhost:${PORT}/`);
  return `http://localhost:${PORT}`;
}

function chromePath() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].filter(Boolean);
  const found = candidates.find((p) => existsSync(p));
  if (!found) throw new Error("Chrome not found. Set CHROME_PATH.");
  return found;
}

let profileDir;
async function startChrome() {
  profileDir = mkdtempSync(join(tmpdir(), "futels-e2e-"));
  const sandbox = process.env.CI ? ["--no-sandbox"] : []; // GitHub's Linux machines need it
  const child = spawn(chromePath(), [...sandbox, "--headless=new", `--remote-debugging-port=${CDP_PORT}`, `--user-data-dir=${profileDir}`, "--no-first-run", "--disable-gpu", "about:blank"], { stdio: "ignore" });
  children.push(child);
  await waitFor(`http://127.0.0.1:${CDP_PORT}/json/version`, 30_000);
}

// ---------- a tiny CDP client ----------
async function openTab() {
  const t = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?about:blank`, { method: "PUT" })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r, j) => {
    ws.addEventListener("open", r, { once: true });
    ws.addEventListener("error", j, { once: true });
  });
  let n = 0;
  const pending = new Map();
  const listeners = new Set();
  ws.addEventListener("message", (m) => {
    const d = JSON.parse(m.data);
    if (pending.has(d.id)) {
      pending.get(d.id)(d);
      pending.delete(d.id);
    } else for (const l of listeners) l(d);
  });
  const send = (method, params = {}) =>
    new Promise((r) => {
      const id = ++n;
      pending.set(id, r);
      ws.send(JSON.stringify({ id, method, params }));
    });
  const ev = async (expression) => {
    const res = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (res.result?.exceptionDetails) throw new Error(res.result.exceptionDetails.exception?.description ?? "evaluate failed");
    return res.result?.result?.value;
  };
  const tab = {
    send,
    ev,
    on: (fn) => listeners.add(fn),
    off: (fn) => listeners.delete(fn),
    async size(width, mobile) {
      await send("Emulation.setDeviceMetricsOverride", { width, height: mobile ? 844 : 900, deviceScaleFactor: 1, mobile });
      await send("Emulation.setTouchEmulationEnabled", { enabled: mobile, maxTouchPoints: mobile ? 5 : 0 });
    },
    async go(url, settle = 1200) {
      const loaded = new Promise((r) => {
        const fn = (d) => {
          if (d.method === "Page.loadEventFired") {
            tab.off(fn);
            r();
          }
        };
        tab.on(fn);
      });
      await send("Page.navigate", { url });
      await Promise.race([loaded, sleep(20_000)]);
      await sleep(settle);
    },
    close: () => ws.close(),
  };
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Network.enable");
  await send("Log.enable");
  return tab;
}

// ---------- page checks ----------
const internal = (u) => u.startsWith(ORIGIN) || u.startsWith("/");
const pathOf = (u) => new URL(u, ORIGIN).pathname;
// Other apps on futels.com are separate deployments (proxied); their pages are checked by their
// own tests, so here they only need to answer.
const OTHER_APP = /^\/(futels-education|futels-ai|futels-agriculture\/app)(\/|$)/;
// Parts that read data the local test server deliberately doesn't have (no database, no upload
// secrets): they answer 404/503 there by design. Checked only against a real site (--base).
const NEEDS_DATABASE = /\/api\/climate\/(air|push)(\?|$)/;
let OWN_SERVER = false;
const expectedMissing = (text) => OWN_SERVER && NEEDS_DATABASE.test(text);

// The fonts the first screen is written in (src/lib/fonts.ts).
const TEXT_FONT = /\/google-sans\.\w+\.woff2$/;
const FIRST_FONTS = { bn: /\/(google-sans|tiro-bangla|tiro-bangla-phone)\.\w+\.woff2$/, en: /\/(google-sans|google-sans-flex|tiro-bangla-few)\.\w+\.woff2$/ };

async function checkPage(tab, path, width, mobile, links) {
  const where = `${path} @${width}`;
  const errors = [];
  const failed = [];
  const onEvent = (d) => {
    if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.split("\n")[0] ?? d.params.exceptionDetails.text);
    if (d.method === "Runtime.consoleAPICalled" && d.params.type === "error") errors.push(d.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 200));
    if (d.method === "Log.entryAdded" && d.params.entry.level === "error" && !/favicon/.test(d.params.entry.url ?? "") && !expectedMissing(d.params.entry.url ?? "")) errors.push(`${d.params.entry.text} ${d.params.entry.url ?? ""}`.slice(0, 200));
    if (d.method === "Network.responseReceived") {
      const { status, url } = d.params.response;
      if (status >= 400 && internal(url) && !/\/_vercel\/(insights|speed-insights)/.test(url) && !expectedMissing(url)) failed.push(`${status} ${url}`);
    }
  };
  tab.on(onEvent);
  await tab.size(width, mobile);
  const res = await fetch(ORIGIN + path, { redirect: "manual" });
  // What the page asks for before its styles are read: tags in the head or, on pages made anew for each visit, a header (in which React
  // writes the commas of a media rule as %2C, and browsers ignore such a request).
  const head = (await res.text()).split("</head>")[0];
  const asked = [...(head.match(/<link [^>]*as="font"[^>]*>/g) ?? []), ...(res.headers.get("link") ?? "").split(/,\s*(?=<)/).filter((l) => !l.includes("%2C"))].join(" ");
  check(res.status === 200, `${where}: answered ${res.status}`);
  await tab.go(ORIGIN + path);
  const info = await tab.ev(`(() => {
    const canon = [...document.querySelectorAll('link[rel=canonical]')].map(l => l.getAttribute('href'));
    const imgs = [...document.images].filter(i => i.offsetParent !== null && !i.hasAttribute('alt')).map(i => i.src);
    const wide = [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > innerWidth + 2 && getComputedStyle(e).position !== 'fixed'; })
      .filter(e => !e.closest('[aria-hidden=true], .marquee, [data-scroll-x]')).slice(0, 3).map(e => e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : ''));
    const faces = [...document.styleSheets].flatMap(s => { try { return [...s.cssRules]; } catch { return []; } }).filter(r => r instanceof CSSFontFaceRule).map(r => r.style);
    const used = (file) => faces.some(f => f.getPropertyValue('src').includes(file) && [...document.fonts].some(d => d.status === 'loaded' && d.family.replaceAll('"', '') === f.getPropertyValue('font-family').replaceAll('"', '') && d.unicodeRange.toUpperCase() === (f.getPropertyValue('unicode-range') || 'U+0-10FFFF').toUpperCase()));
    const early = [...document.querySelectorAll('link[rel=preload][as=font]')].filter(l => !l.media || matchMedia(l.media).matches).map(l => new URL(l.href).pathname);
    return {
      title: document.title,
      lang: document.querySelector('[lang]')?.getAttribute('lang') ?? document.documentElement.lang,
      canon, h1: document.querySelectorAll('h1').length,
      scrollW: document.documentElement.scrollWidth, innerW: innerWidth, wide, imgs, unusedFonts: early.filter(file => !used(file)),
      hidden: getComputedStyle(document.body).display === 'none', pageLang: document.querySelector('.futels-marketing[lang]')?.lang, fonts: performance.getEntriesByType('resource').map(r => new URL(r.name).pathname).filter(p => p.endsWith('.woff2')),
      links: [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')),
    };
  })()`);
  check(Boolean(info.title?.trim()), `${where}: no <title>`);
  check(info.canon.length === 1, `${where}: ${info.canon.length} canonical links`);
  check(info.h1 >= 1, `${where}: no <h1>`);
  check(Boolean(info.lang), `${where}: no lang attribute`);
  check(info.scrollW <= info.innerW + 1, `${where}: page scrolls sideways (${info.scrollW}px > ${info.innerW}px) ${info.wide.join(", ")}`);
  check(info.imgs.length === 0, `${where}: images without alt: ${info.imgs.join(", ")}`);
  check(info.unusedFonts.length === 0, `${where}: asks early for fonts it doesn't use: ${info.unusedFonts.join(", ")}`);
  check(!info.hidden, `${where}: the page stays hidden (it waits for its letters)`);
  const late = info.fonts.filter((file) => (FIRST_FONTS[info.pageLang] ?? TEXT_FONT).test(file) && !asked.includes(file));
  check(late.length === 0, `${where}: doesn't ask early for a font of its first screen: ${late.join(", ")}`);
  await sleep(300);
  tab.off(onEvent);
  check(errors.length === 0, `${where}: JavaScript errors: ${[...new Set(errors)].join(" | ")}`);
  check(failed.length === 0, `${where}: failed requests: ${[...new Set(failed)].join(", ")}`);
  for (const l of info.links) if (l.startsWith("/") && !l.startsWith("//")) links.add(l.split("#")[0] || "/");
}

// ---------- journeys ----------
async function journeys(tab) {
  // Desktop: the Product menu opens, and the language link goes to the Bangla page.
  await tab.size(1280, false);
  await tab.go(`${BASE}/`);
  await tab.ev(`document.querySelector('.nav-trigger').click()`);
  await sleep(400);
  check(await tab.ev(`document.querySelector('.nav-trigger').getAttribute('aria-expanded') === 'true' && !document.querySelector('.nav-panel')?.hidden`), "desktop: Product menu doesn't open");
  await tab.ev(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`);
  await sleep(300);
  check(await tab.ev(`document.querySelector('.nav-trigger').getAttribute('aria-expanded') !== 'true'`), "desktop: Escape doesn't close the Product menu");
  check((await tab.ev(`document.querySelector('.nav-lang')?.getAttribute('href')`)) === "/en", "desktop: Bangla page's language switch doesn't point at /en");
  await tab.go(`${BASE}/en/work`);
  check((await tab.ev(`document.querySelector('.nav-lang')?.getAttribute('href')`)) === "/work", "desktop: English page's switch doesn't point back at /work");
  check((await tab.ev(`document.querySelector('.futels-marketing')?.lang`)) === "en", "/en/work isn't marked as English");
  await tab.go(`${BASE}/bn/work`);
  check((await tab.ev(`location.pathname`)) === "/work", "old /bn/work address doesn't go to /work");
  await tab.ev(`localStorage.clear()`);

  // Phone: the menu button opens the sheet right under the bar, and a link closes it.
  await tab.size(390, true);
  await tab.go(`${BASE}/`);
  await tab.ev(`document.querySelector('.nav-menu-btn').click()`);
  await sleep(500);
  const sheet = await tab.ev(`(() => { const s = document.querySelector('.nav-sheet'); const h = document.querySelector('.site-nav'); return { open: !s.hidden, top: Math.round(s.getBoundingClientRect().top), bar: Math.round(h.getBoundingClientRect().bottom) }; })()`);
  check(sheet.open, "phone: menu doesn't open");
  check(Math.abs(sheet.top - sheet.bar) <= 2, `phone: menu starts at ${sheet.top}px, the bar ends at ${sheet.bar}px`);
  check(await tab.ev(`document.documentElement.style.overflow === 'hidden'`), "phone: page behind the open menu still scrolls");
  await tab.ev(`document.querySelector('.nav-sheet a[href="/store"]').click()`);
  await sleep(1500);
  check((await tab.ev(`location.pathname`)) === "/store", "phone: menu link doesn't navigate");
  check(await tab.ev(`document.querySelector('.nav-sheet').hidden`), "phone: menu stays open after following a link");

  // Contact: preselected topic from the link, a server-side check answered in Bangla, and the
  // browser's own Formspree copy (intercepted here, never sent).
  await tab.size(1280, false);
  await tab.go(`${BASE}/contact?topic=web`);
  check((await tab.ev(`document.querySelector('#contact-topic').value`)) === "web", "contact: ?topic=web isn't preselected");

  if (!READ_ONLY) {
    const caught = [];
    await tab.send("Fetch.enable", { patterns: [{ urlPattern: "https://formspree.io/*" }] });
    const onPaused = (d) => {
      if (d.method !== "Fetch.requestPaused") return;
      caught.push(d.params.request);
      tab.send("Fetch.fulfillRequest", {
        requestId: d.params.requestId,
        responseCode: 200,
        responseHeaders: [{ name: "Content-Type", value: "application/json" }, { name: "Access-Control-Allow-Origin", value: "*" }],
        body: Buffer.from('{"ok":true}').toString("base64"),
      });
    };
    tab.on(onPaused);

    const fill = (name, email, message) => `(() => { const f = document.querySelector('form.contact-form');
      const set = (n, v) => { const el = f.elements[n]; const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement : el.tagName === 'SELECT' ? HTMLSelectElement : HTMLInputElement;
        Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
      set('name', ${JSON.stringify(name)}); set('email', ${JSON.stringify(email)}); set('topic', 'project'); set('message', ${JSON.stringify(message)}); f.requestSubmit(); })()`;

    await tab.go(`${BASE}/contact`, 2000);
    await tab.ev(fill("   ", "e2e@example.com", "এটা একটা স্বয়ংক্রিয় পরীক্ষা, এটা মুছে ফেলুন।"));
    await sleep(2500);
    const error = await tab.ev(`document.querySelector('.contact-error')?.textContent ?? ''`);
    check(/[ঀ-৿]/.test(error), `contact: a blank name should get a Bangla error, got "${error}"`);
    check(caught.length === 0, `contact: a refused message must not go to Formspree, sent ${caught.length}`);

    // A good message: once the server accepts it, the browser forwards one copy to Formspree.
    // (This server has no database or email, so it answers "fallback": still accepted.)
    await tab.go(`${BASE}/contact`, 2000);
    await tab.ev(fill("E2E Test", "e2e@example.com", "এটা একটা স্বয়ংক্রিয় পরীক্ষা, এটা মুছে ফেলুন।"));
    for (let i = 0; i < 20 && caught.length === 0; i++) await sleep(500);
    check(caught.length === 1, `contact: an accepted message should send one Formspree copy, sent ${caught.length}`);
    check(caught.every((r) => r.method === "POST"), "contact: Formspree request needed a CORS preflight (it should be a plain form post)");
    check(/E2E Test/.test(caught[0]?.postData ?? ""), "contact: the Formspree copy doesn't carry the message");
    tab.off(onPaused);
    await tab.send("Fetch.disable");
  }

  // Link prefetches inside the Education and AI apps go through futels.com (src/proxy.ts).
  for (const path of ["/futels-ai/chat", "/futels-education/en"]) {
    const r = await fetch(`${BASE}${path}?_rsc=e2e`, { headers: { RSC: "1", "Next-Router-Prefetch": "1", "Next-Router-Segment-Prefetch": "/_tree" } });
    check(r.status === 200, `prefetch of ${path} through futels.com answered ${r.status}`);
  }

  // The farmer app's places API (location in a POST body, never the URL).
  const post = (body) => fetch(`${BASE}/api/places`, { method: "POST", headers: { "Content-Type": "application/json" }, body });
  const places = await post(JSON.stringify({ lat: 23.7104, lon: 90.4074 }));
  const placeJson = await places.json().catch(() => null);
  check(places.ok && Boolean(placeJson?.place?.name), `places API (Dhaka): ${places.status} ${JSON.stringify(placeJson)?.slice(0, 120)}`);
  check((await post(JSON.stringify({ lat: 51.5, lon: -0.12 }))).status === 400, "places API: a point outside Bangladesh isn't refused");
  check((await post("not json")).status === 400, "places API: a broken body isn't refused");
  check((await fetch(`${BASE}/api/places?lat=23.7&lon=90.4`)).status === 405, "places API: GET (location in the URL) should be refused");
}

// ---------- run ----------
async function main() {
  const started = Date.now();
  if (!BASE) {
    BASE = await startServer();
    OWN_SERVER = true;
  }
  BASE = BASE.replace(/\/$/, "");
  ORIGIN = new URL(BASE).origin;
  log(`Testing ${BASE}${READ_ONLY ? " (read-only)" : ""}`);
  await startChrome();
  const tab = await openTab();

  const sitemap = await (await fetch(`${BASE}/sitemap.xml`)).text();
  const paths = [...new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => pathOf(m[1])))];
  check(paths.length > (PAGES_ONLY ? 0 : 10), `sitemap lists only ${paths.length} pages`);
  const pages = PAGES_ONLY ? paths : paths.filter((p) => !OTHER_APP.test(p));
  log(`${pages.length} pages from the sitemap, each at 1280px and 390px`);

  const links = new Set();
  for (const p of pages) {
    await checkPage(tab, p, 1280, false, links);
    await checkPage(tab, p, 390, true, links);
    process.stdout.write(".");
  }
  log("");

  // Every link to another page of this site.
  const toCheck = [...links].filter((l) => !pages.includes(l.split("?")[0]));
  for (const l of toCheck) {
    const r = await fetch(ORIGIN + l, { redirect: "manual" });
    check(r.status < 400, `link ${l} answers ${r.status}`);
  }
  log(`${toCheck.length} more linked addresses checked`);

  if (PAGES_ONLY) return finish(tab, started);
  // Special answers.
  const notFound = await fetch(`${BASE}/no-such-page-${Date.now()}`);
  check(notFound.status === 404, `missing page answers ${notFound.status}, not 404`);
  const dash = await fetch(`${BASE}/dashboard`, { redirect: "manual" });
  check([200, 302, 303, 307, 308].includes(dash.status), `/dashboard signed out answers ${dash.status}`);
  const index = await fetch(`${BASE}/index`, { redirect: "manual" });
  check([301, 308].includes(index.status), `/index should redirect, answered ${index.status}`);
  const robots = await (await fetch(`${BASE}/robots.txt`)).text();
  check(/Sitemap:/i.test(robots), "robots.txt has no Sitemap line");
  // Drawn first, scripts after (scripts/paint-first.mts). That the page still comes alive is what the menu checks below show.
  for (const home of ["/", "/en"]) {
    const html = await (await fetch(BASE + home)).text();
    check(html.includes("first-contentful-paint") && !/<script src="[^"]*\/_next\/static\/[^"]*" async=""/.test(html), `${home}: its scripts start before the page has been drawn`);
  }

  await journeys(tab);
  finish(tab, started);
}

function finish(tab, started) {
  tab.close();
  const secs = Math.round((Date.now() - started) / 1000);
  log(`\n${passed} checks passed, ${failures.length} failed (${secs}s)`);
  for (const f of failures) log(`  ✗ ${f}`);
  cleanup();
  try {
    rmSync(profileDir, { recursive: true, force: true });
  } catch {}
  process.exit(failures.length ? 1 : 0);
}

main().catch((error) => {
  console.error(error);
  cleanup();
  process.exit(1);
});
