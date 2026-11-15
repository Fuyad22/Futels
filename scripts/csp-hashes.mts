// Runs after `next build` (see the "build" script in package.json).
//
// Next.js writes small inline scripts into every page (the page's data, its start-up code). Allowing them with
// 'unsafe-inline' also lets an attacker's injected script run, so instead this gives each static page its own
// Content Security Policy that names its inline scripts by hash (a fingerprint of the exact text) and has no
// 'unsafe-inline'. The browser then runs those scripts and refuses any other.
//
// How: it reads every prerendered page, hashes its inline scripts, and adds one Content-Security-Policy rule per
// page to the build's header rules, after the default policy so it replaces it on that page. There are two layouts:
//  - on Vercel, the build writes Vercel's own output (.next/output): rules go in .next/output/config.json and the
//    pages are .next/output/functions/**/*.prerender-fallback.html;
//  - anywhere else (a local build, `next start`), rules go in .next/routes-manifest.json and the pages are
//    .next/server/app/**/*.html.
// Pages built on request (login, dashboard, API) keep the default policy.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { contentSecurityPolicy } from "../src/lib/csp-policy.ts";

const vercelConfigPath = path.join(".next", "output", "config.json");
const onVercel = existsSync(vercelConfigPath);
const pagesDir = onVercel ? path.join(".next", "output", "functions") : path.join(".next", "server", "app");
const pageSuffix = onVercel ? ".prerender-fallback.html" : ".html";

function* files(dir: string): Generator<string> {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) yield* files(full);
    else if (name.endsWith(pageSuffix)) yield full;
  }
}

/** "/", "/en", "/news/some-post" from "en.prerender-fallback.html" or "news/some-post.html". */
function routeOf(file: string): string | null {
  const relative = path.relative(pagesDir, file).split(path.sep).join("/").slice(0, -pageSuffix.length);
  if (relative.split("/").some((part) => part.startsWith("_"))) return null; // _not-found, _global-error
  return "/" + relative.replace(/(^|\/)index$/, "").replace(/\/$/, "");
}

/** The inline scripts that run (not JSON data blocks such as ld+json, which a browser never executes). */
function inlineScriptHashes(html: string): string[] {
  const hashes = new Set<string>();
  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    const [, attributes, body] = match;
    if (/\ssrc\s*=/.test(attributes)) continue;
    const type = /\stype\s*=\s*["']?([^"'\s>]+)/.exec(attributes)?.[1]?.toLowerCase();
    if (type && type !== "text/javascript" && type !== "module") continue;
    if (!body.trim()) continue;
    hashes.add(`'sha256-${createHash("sha256").update(body, "utf8").digest("base64")}'`);
  }
  return [...hashes].sort();
}

const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const pages: { route: string; value: string }[] = [];
let scripts = 0;
let longest = 0;
if (existsSync(pagesDir)) {
  for (const file of files(pagesDir)) {
    const route = routeOf(file);
    if (!route) continue;
    const hashes = inlineScriptHashes(readFileSync(file, "utf8"));
    const value = contentSecurityPolicy(hashes);
    pages.push({ route, value });
    scripts += hashes.length;
    longest = Math.max(longest, value.length);
  }
}

// If the build output ever changes shape and nothing is found, stop: shipping without the strict policy
// would quietly bring back the weaker one.
if (pages.length < 10) {
  throw new Error(`csp-hashes: only ${pages.length} static pages found in ${pagesDir} (${onVercel ? "Vercel" : "standard"} layout); expected dozens`);
}
if (longest > 8000) throw new Error("A Content-Security-Policy header is over 8000 characters; check the hashing.");

if (onVercel) {
  const config = JSON.parse(readFileSync(vercelConfigPath, "utf8"));
  const routes: Record<string, unknown>[] = config.routes ?? [];
  // After the last rule that sets the default policy, so these replace it for their page.
  let insertAt = -1;
  routes.forEach((rule, index) => {
    if (JSON.stringify(rule).includes("Content-Security-Policy")) insertAt = index;
  });
  if (insertAt < 0) throw new Error("csp-hashes: no Content-Security-Policy rule found in Vercel's routes to add after");
  const added = pages.map(({ route, value }) => ({
    src: route === "/" ? "^/$" : `^${escapeRegex(route)}(?:/)?$`,
    headers: { "Content-Security-Policy": value },
    continue: true,
  }));
  routes.splice(insertAt + 1, 0, ...added);
  config.routes = routes;
  writeFileSync(vercelConfigPath, JSON.stringify(config, null, 2));
} else {
  const manifestPath = path.join(".next", "routes-manifest.json");
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  manifest.headers = [
    ...manifest.headers,
    ...pages.map(({ route, value }) => ({
      source: route,
      regex: route === "/" ? "^/$" : `^${escapeRegex(route)}(?:/)?$`,
      headers: [{ key: "Content-Security-Policy", value }],
    })),
  ];
  writeFileSync(manifestPath, JSON.stringify(manifest));
}

console.log(`csp-hashes: strict policy for ${pages.length} static pages (${scripts} inline scripts hashed, longest header ${longest} characters, ${onVercel ? "Vercel" : "standard"} layout)`);
