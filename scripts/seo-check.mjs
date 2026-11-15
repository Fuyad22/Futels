// Daily SEO health check for www.futels.com: are the pages search engines need live, indexable
// and carrying the right title, canonical address and structured data (company + founder)?
// Usage: node scripts/seo-check.mjs   (exit code 1 when any check fails)
const SITE = "https://www.futels.com";

const results = [];
const check = (name, ok, detail = "") => results.push({ name, ok: Boolean(ok), detail });

async function get(path) {
  const res = await fetch(SITE + path, { redirect: "follow", headers: { "user-agent": "futels-seo-check" } });
  return { status: res.status, type: res.headers.get("content-type") ?? "", text: await res.text() };
}

function jsonLd(html) {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  return blocks.flatMap((m) => {
    try {
      const data = JSON.parse(m[1]);
      return data["@graph"] ?? [data];
    } catch {
      return [];
    }
  });
}

const tag = (html, re) => html.match(re)?.[1] ?? "";
const noindex = (html) => /<meta name="robots" content="[^"]*noindex/i.test(html);

// Public pages that must be indexable, each with its expected canonical path.
const PAGES = ["/", "/founder", "/work", "/futels-web", "/contact", "/news", "/trust", "/privacy", "/terms"];

for (const path of PAGES) {
  try {
    const page = await get(path);
    const canonical = tag(page.text, /<link rel="canonical" href="([^"]+)"/);
    const title = tag(page.text, /<title>([^<]*)<\/title>/);
    check(`${path} is live`, page.status === 200, `HTTP ${page.status}`);
    check(`${path} is indexable`, !noindex(page.text), noindex(page.text) ? "has noindex" : "");
    check(`${path} has a title`, title.length > 0, title);
    check(`${path} canonical`, canonical === SITE + (path === "/" ? "" : path) || canonical === SITE + path, canonical || "missing");

    if (path === "/") {
      const graph = jsonLd(page.text);
      const org = graph.find((n) => n["@type"] === "Organization");
      check("homepage Organization data", org?.name === "Futels", org ? "" : "missing");
      check("homepage names Futels Technology", org?.alternateName?.includes?.("Futels Technology"), "");
      check("homepage founder is Fuyad Hassan", org?.founder?.name === "Fuyad Hassan", org?.founder?.name ?? "missing");
      check("homepage logo set", Boolean(org?.logo), org?.logo ?? "missing");
    }
    if (path === "/founder") {
      const graph = jsonLd(page.text);
      const person = graph.find((n) => n["@type"] === "Person");
      const profile = graph.find((n) => n["@type"] === "ProfilePage");
      check("founder Person data", person?.name === "Fuyad Hassan", person ? "" : "missing");
      check("founder job title", /Founder/.test(person?.jobTitle ?? ""), person?.jobTitle ?? "missing");
      check("founder ProfilePage data", Boolean(profile), profile ? "" : "missing");
      check("founder profile links (sameAs)", (person?.sameAs?.length ?? 0) >= 2, String(person?.sameAs?.length ?? 0));
      if (person?.image) {
        const img = await fetch(person.image, { method: "HEAD" });
        check("founder photo loads", img.ok, `HTTP ${img.status}`);
      }
    }
  } catch (error) {
    check(`${path} reachable`, false, String(error));
  }
}

try {
  const sitemap = await get("/sitemap.xml");
  check("sitemap.xml live", sitemap.status === 200, `HTTP ${sitemap.status}`);
  for (const path of ["/", "/founder"]) {
    const loc = path === "/" ? `<loc>${SITE}</loc>` : `<loc>${SITE}${path}</loc>`;
    check(`sitemap lists ${path}`, sitemap.text.includes(loc), "");
  }
  const robots = await get("/robots.txt");
  check("robots.txt live", robots.status === 200, `HTTP ${robots.status}`);
  check("robots.txt allows the site", /Allow: \/\s/.test(robots.text) && !/Disallow: \/\s*$/m.test(robots.text), "");
  check("robots.txt points to the sitemap", robots.text.includes(`${SITE}/sitemap.xml`), "");
  // No public page may match a Disallow rule (a rule matches every address that starts with it,
  // so "/new" would block "/news"). "$" at the end means the address must end there.
  const rules = robots.text.split(/\r?\n/).filter((l) => /^Disallow:/i.test(l)).map((l) => l.replace(/^Disallow:\s*/i, "").trim()).filter(Boolean);
  const blocks = (rule, path) => (rule.endsWith("$") ? path === rule.slice(0, -1) : path.startsWith(rule));
  const extra = ["/news/futels-ai-early-access", "/en", "/en/news", "/store", "/futels-ai", "/futels-education", "/futels-agriculture", "/futels-security"];
  for (const path of [...PAGES, ...extra]) {
    const rule = rules.find((r) => blocks(r, path));
    check(`robots.txt does not block ${path}`, !rule, rule ? `blocked by Disallow: ${rule}` : "");
  }
  for (const path of ["/favicon.ico", "/icons/futels-512.png", "/BingSiteAuth.xml"]) {
    const res = await fetch(SITE + path, { method: "HEAD" });
    check(`${path} live`, res.ok, `HTTP ${res.status}`);
  }
} catch (error) {
  check("site files reachable", false, String(error));
}

const failed = results.filter((r) => !r.ok);
for (const r of failed) console.log(`FAIL  ${r.name}${r.detail ? `  (${r.detail})` : ""}`);
console.log(`${results.length - failed.length}/${results.length} checks passed${failed.length ? "" : ": all good"}`);
process.exit(failed.length ? 1 : 0);
