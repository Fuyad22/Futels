// Runs after `next build` and before scripts/csp-hashes.mts, which has to see the finished pages (see the "build" script
// in package.json). It makes the home page, in both languages, draw itself before its scripts start: src/lib/paint-first.ts.
import { readFileSync, writeFileSync } from "node:fs";
import { scriptsAfterPaint } from "../src/lib/paint-first.ts";
import { builtPages, pagesDir } from "./built-pages.mts";

const PAGES = ["/", "/en"];

const done: string[] = [];
for (const { route, file } of builtPages()) {
  if (!PAGES.includes(route)) continue;
  const page = scriptsAfterPaint(readFileSync(file, "utf8"));
  if (page === null) continue;
  writeFileSync(file, page);
  done.push(route);
}

const left = PAGES.filter((route) => !done.includes(route));
if (done.length) console.log(`paint-first: ${done.join(" and ")} drawn before the scripts start`);
// Not worth stopping a release for: the page works as Next.js built it, only its first picture comes later.
if (left.length) console.warn(`paint-first: ${left.join(" and ")} left as Next.js built it (not found in ${pagesDir}, or built differently than expected)`);
