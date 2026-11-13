// Runs after `next build` (see the "build" script in package.json).
//
// Next.js writes small inline scripts into every page (the page's data, its start-up code). Allowing them with
// 'unsafe-inline' also lets an attacker's injected script run, so instead this gives each static page its own
// Content Security Policy that names its inline scripts by hash (a fingerprint of the exact text) and has no
// 'unsafe-inline'. The browser then runs those scripts and refuses any other.
//
// How: it reads every prerendered page in .next/server/app, hashes its inline scripts, and adds one
// Content-Security-Policy rule per page to .next/routes-manifest.json, which Next (and Vercel) read to set
// response headers. Pages built on request (login, dashboard, API) keep the default policy.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { contentSecurityPolicy } from "../src/lib/csp-policy.ts";

const appDir = path.join(".next", "server", "app");
const manifestPath = path.join(".next", "routes-manifest.json");

function* htmlFiles(dir: string): Generator<string> {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) yield* htmlFiles(full);
    else if (name.endsWith(".html")) yield full;
  }
}

/** "/", "/bn", "/news/some-post" from ".next/server/app/news/some-post.html". */
function routeOf(file: string): string | null {
  const relative = path.relative(appDir, file).split(path.sep).join("/").replace(/\.html$/, "");
  if (relative.split("/").some((part) => part.startsWith("_"))) return null; // _not-found, _global-error
  const route = "/" + relative.replace(/(^|\/)index$/, "");
  return route === "/" ? "/" : route.replace(/\/$/, "");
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

const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const rules: { source: string; regex: string; headers: { key: string; value: string }[] }[] = [];
let longest = 0;
let scripts = 0;

for (const file of htmlFiles(appDir)) {
  const route = routeOf(file);
  if (!route) continue;
  const hashes = inlineScriptHashes(readFileSync(file, "utf8"));
  const value = contentSecurityPolicy(hashes);
  longest = Math.max(longest, value.length);
  scripts += hashes.length;
  rules.push({
    source: route,
    regex: route === "/" ? "^/$" : `^${escapeRegex(route)}(?:/)?$`,
    headers: [{ key: "Content-Security-Policy", value }],
  });
}

// If the build output ever changes shape and nothing is found, stop: shipping without the strict policy
// would quietly bring back the weaker one.
if (rules.length < 10) {
  // Say what the build produced, so a failure on the build server can be understood from its log alone.
  const walk = (dir: string): string[] => readdirSync(dir).flatMap((n) => (statSync(path.join(dir, n)).isDirectory() ? walk(path.join(dir, n)) : [path.join(dir, n)]));
  const files = walk(appDir);
  const byExtension: Record<string, number> = {};
  for (const f of files) byExtension[path.extname(f) || "(none)"] = (byExtension[path.extname(f) || "(none)"] ?? 0) + 1;
  // Where else did the build put pages? (Vercel's build uses a different output layout.)
  const all = walk(".next").filter((f) => !f.includes("node_modules") && !f.includes(`${path.sep}cache${path.sep}`) && !f.includes(`${path.sep}server${path.sep}app${path.sep}`));
  const htmlAnywhere = all.filter((f) => f.endsWith(".html")).slice(0, 6);
  const tree = (d: string) => { try { return readdirSync(d).slice(0, 25).join(","); } catch { return "(none)"; } };
  console.error(`csp-hashes DIAG html-elsewhere=${htmlAnywhere.join(" | ")} output=${tree(".next/output")} adapter=${tree(".next/adapter")} output/static=${tree(".next/output/static")} output/functions=${tree(".next/output/functions")}`);
  try { console.error("csp-hashes DIAG output/config.json=" + readFileSync(".next/output/config.json", "utf8").slice(0, 900)); } catch { /* none */ }
  try { console.error("csp-hashes DIAG deterministic-manifest-head=" + readFileSync(".next/routes-manifest-deterministic.json", "utf8").slice(0, 400)); } catch { /* none */ }
  throw new Error(
    `csp-hashes: only ${rules.length} static pages found in ${appDir}; expected dozens. ` +
      `cwd=${process.cwd()} files=${files.length} byExtension=${JSON.stringify(byExtension)} ` +
      `first=${files.slice(0, 8).join(", ")} .next=${readdirSync(".next").join(", ")}`,
  );
}

// Added last, so they replace the default policy on these pages.
manifest.headers = [...manifest.headers, ...rules];
writeFileSync(manifestPath, JSON.stringify(manifest));
console.log(`csp-hashes: strict policy for ${rules.length} static pages (${scripts} inline scripts hashed, longest header ${longest} characters)`);
if (longest > 8000) throw new Error("A Content-Security-Policy header is over 8000 characters; check the hashing.");
