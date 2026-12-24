// The prerendered pages of a finished build, for the steps that run after `next build` (paint-first.mts, csp-hashes.mts).
// There are two layouts:
//  - on Vercel, the build writes Vercel's own output (.next/output) and the pages are
//    .next/output/functions/**/*.prerender-fallback.html;
//  - anywhere else (a local build, `next start`) they are .next/server/app/**/*.html.
import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

export const vercelConfigPath = path.join(".next", "output", "config.json");
export const onVercel = existsSync(vercelConfigPath);
export const pagesDir = onVercel ? path.join(".next", "output", "functions") : path.join(".next", "server", "app");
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

export function builtPages(): { route: string; file: string }[] {
  if (!existsSync(pagesDir)) return [];
  return [...files(pagesDir)].flatMap((file) => {
    const route = routeOf(file);
    return route ? [{ route, file }] : [];
  });
}
