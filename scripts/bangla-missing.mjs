// Lists every English sentence the Bangla pages (the plain addresses) look up, and which ones have no
// Bangla in src/lib/i18n-bn.ts yet (those show in English until added).
// Usage, from the repo root:  node scripts/bangla-missing.mjs . --missing
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.argv[2];
const read = (p) => readFileSync(join(root, p), "utf8");
const keys = new Set();

// t("…") calls in the translated components.
for (const f of [
  "src/components/pages/home.tsx", "src/components/pages/founder.tsx", "src/components/pages/work.tsx",
  "src/components/pages/futels-web.tsx", "src/components/pages/contact.tsx", "src/components/pages/news.tsx",
  "src/components/site-nav.tsx", "src/components/site-footer.tsx", "src/lib/actions.ts",
]) {
  const src = read(f);
  for (const m of src.matchAll(/\bt\(\s*"((?:[^"\\]|\\.)*)"\s*\)/g)) keys.add(JSON.parse(`"${m[1]}"`));
}
// Data that goes through t() at render time: every string value in these modules.
const strings = (p, fields) => {
  const src = read(p);
  const re = new RegExp(`\\b(?:${fields.join("|")}):\\s*\\n?\\s*"((?:[^"\\\\]|\\\\.)*)"`, "g");
  for (const m of src.matchAll(re)) keys.add(JSON.parse(`"${m[1]}"`));
};
strings("src/lib/products.ts", ["summary", "description", "label", '"in-development"', "available", "planned", '"taking-projects"']);
strings("src/lib/work.ts", ["kind", "status", "summary", "label"]);
strings("src/lib/web-services.ts", ["name", "summary", "title", "body", "q", "a"]);
strings("src/lib/news.ts", ["title", "summary", "topic", "label"]);
strings("src/lib/founder.ts", ["name", "role", "education", "bio"]);
strings("src/lib/contact-topics.ts", ["project", "web", "product", "security", "support", "other"]);
strings("src/components/pages/home.tsx", ["q", "a", "title", "text"]);
strings("src/components/pages/founder.tsx", ["note"]);
strings("src/components/pages/contact.tsx", ["title", "body"]);
strings("src/components/site-footer.tsx", ["title", "label"]);
strings("src/components/site-nav.tsx", ["label"]);
// Arrays of plain strings: highlights, includes, stack, news bodies.
for (const p of ["src/lib/work.ts", "src/lib/web-services.ts", "src/lib/news.ts"]) {
  const src = read(p);
  for (const block of src.matchAll(/(?:highlights|includes|stack|body):\s*\[([\s\S]*?)\]/g)) {
    for (const m of block[1].matchAll(/"((?:[^"\\]|\\.)*)"/g)) keys.add(JSON.parse(`"${m[1]}"`));
  }
}
// The contact action's validation messages.
for (const m of read("src/lib/actions.ts").matchAll(/\.(?:min|max|email|refine)\([^"]*"((?:[^"\\]|\\.)*)"\)/g)) keys.add(JSON.parse(`"${m[1]}"`));
for (const m of read("src/lib/actions.ts").matchAll(/fail\("((?:[^"\\]|\\.)*)"\)/g)) keys.add(JSON.parse(`"${m[1]}"`));

const bnSrc = read("src/lib/i18n-bn.ts");
const have = new Set([...bnSrc.matchAll(/^\s*"((?:[^"\\]|\\.)*)":/gm)].map((m) => JSON.parse(`"${m[1]}"`)));
const missing = [...keys].filter((k) => !have.has(k) && /[a-z]/i.test(k) && !/^(https?:|\/)/.test(k));
const unused = [...have].filter((k) => !keys.has(k));
console.log(`keys ${keys.size}, translated ${keys.size - missing.length}, missing ${missing.length}, unused ${unused.length}`);
if (process.argv[3] === "--missing") missing.forEach((k) => console.log(JSON.stringify(k)));
if (process.argv[3] === "--unused") unused.forEach((k) => console.log(JSON.stringify(k)));
