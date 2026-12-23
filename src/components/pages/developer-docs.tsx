import { CodeBlock, type Sample } from "@/components/docs/code-block";
import { DocsNav, type NavGroup } from "@/components/docs/docs-nav";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { API_PLANS, COST } from "@/lib/api/plans";
import { PATHS } from "@/lib/api/paths";
import { OPERATIONS, type Operation } from "@/lib/api/services";
import { highlight, type Lang as CodeLang } from "@/lib/docs-highlight";
import { href, type Lang } from "@/lib/i18n";
import "@/app/marketing.css";
import "@/app/marketing-api-docs.css";

// futels.com/developers/docs: the Futels API reference, laid out like the big API docs: a sidebar, one section per
// endpoint with its parameters on the left and request/response samples (cURL, JavaScript, Python, with Copy) on the
// right. Parameters, units and paths come from the API itself (lib/api/services.ts, paths.ts, plans.ts), so the docs
// can't drift from what the API accepts. Code stays in English; the words around it follow the page's language.

const ORIGIN = "https://www.futels.com";
const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
const num = (value: number, bn: boolean) => (bn ? value.toLocaleString("en-IN").replace(/\d/g, (d) => BN_DIGITS[Number(d)]) : value.toLocaleString("en"));

type Words = { en: string; bn: string };
const w = (en: string, bn: string): Words => ({ en, bn });

const sample = (label: string, lang: CodeLang, code: string): Sample => ({ label, code, tokens: highlight(code, lang) });

// ---------- per-endpoint docs ----------

type EndpointDoc = {
  id: string;
  group: "climate" | "shield" | "security" | "library" | "agriculture";
  title: Words;
  summary: Words;
  /** Bangla for each parameter's description (the English comes from the API's own schema). */
  paramsBn: Record<string, string>;
  example: Record<string, string | boolean>;
  response: string;
};

const DOCS: Record<string, EndpointDoc> = {
  list_districts: {
    id: "districts", group: "climate",
    title: w("List districts", "জেলার তালিকা"),
    summary: w("The 64 districts with their keys, English and Bangla names, division and position. Use a key with the other climate endpoints.", "৬৪ জেলার কী, ইংরেজি ও বাংলা নাম, বিভাগ আর অবস্থান। অন্য আবহাওয়ার ঠিকানায় এই কী ব্যবহার করুন।"),
    paramsBn: {},
    example: {},
    response: `{
  "districts": [
    {
      "key": "dhaka",
      "en": "Dhaka",
      "bn": "ঢাকা",
      "division": "dhaka",
      "division_name": "Dhaka Division",
      "lat": 23.81,
      "lon": 90.41
    }
  ]
}`,
  },
  find_places: {
    id: "places", group: "climate",
    title: w("Find a union", "ইউনিয়ন খোঁজা"),
    summary: w("Finds unions, paurashavas and city areas by name, in Bangla or English, best match first. Each has an id for the weather forecast's place parameter; ids never change, so look a place up once and keep its id. Many unions share a name: add the upazila or district. With only district, lists every place in it.", "নাম দিয়ে ইউনিয়ন, পৌরসভা আর শহরের এলাকা খোঁজে, বাংলা বা ইংরেজিতে, সবচেয়ে কাছের মিল আগে। প্রতিটার একটা আইডি থাকে, আবহাওয়ার পূর্বাভাসে place হিসেবে সেটা দিন। আইডি কখনো বদলায় না, তাই একবার খুঁজে রেখে দিলেই হয়। একই নামের অনেক ইউনিয়ন আছে, তাই সাথে উপজেলা বা জেলার নাম দিন। শুধু district দিলে সেই জেলার সব জায়গা আসে।"),
    paramsBn: { q: "জায়গার নাম, যেমন 'Savar', 'নিশানবাড়িয়া', 'Nishanbaria, Barguna'। উপজেলা বা জেলার নাম দিলেও চলে।", district: "শুধু এই জেলার জায়গা (কী বা নাম)।" },
    example: { q: "Nishanbaria, Barguna" },
    response: `{
  "places": [
    {
      "id": "u2433",
      "kind": "union",
      "en": "Nishanbaria",
      "bn": "নিশানবাড়ীয়া",
      "upazila": { "bn": "তালতলি", "en": "Taltali" },
      "district": "barguna",
      "lat": 21.9429,
      "lon": 90.0632
    }
  ],
  "more": false
}`,
  },
  get_weather: {
    id: "weather", group: "climate",
    title: w("Weather forecast", "আবহাওয়ার পূর্বাভাস"),
    summary: w("The weather right now, the coming days and any heat, cold, heavy rain, wind or air-pollution warnings for the next 3 days, for one union, paurashava or city area (place), a district's town (district), or all 64 districts (neither). Data from MET Norway, refreshed about every 30 minutes; now is worked out for the minute you ask. The forecast's own grid is about 10 km, corrected for the height of the ground, so neighbouring unions often get the same numbers; air pollution is known by district. From 2 pm Bangladesh time, today's max is null: only the hours still ahead are forecast.", "একটা ইউনিয়ন, পৌরসভা বা শহরের এলাকা (place), একটা জেলা শহর (district), বা কোনোটাই না দিলে ৬৪ জেলার এখনকার আবহাওয়া, সামনের দিনগুলো, আর আগামী ৩ দিনের গরম, ঠান্ডা, ভারী বৃষ্টি, ঝড়ো বাতাস বা বায়ুদূষণের সতর্কতা। তথ্য MET Norway-র, প্রায় ৩০ মিনিট পরপর নতুন হয়; now হিসাব হয় ঠিক যে মিনিটে চাইছেন সেই সময়ের। পূর্বাভাসের নিজের ঘর প্রায় ১০ কিলোমিটারের, জায়গার উচ্চতা ধরে তাপমাত্রা ঠিক করা, তাই পাশাপাশি ইউনিয়নে প্রায়ই একই সংখ্যা আসে; বায়ুদূষণ জানা যায় জেলা ধরে। দুপুর ২টার পর আজকের max null থাকে, কারণ পূর্বাভাসে শুধু সামনের ঘণ্টাগুলো থাকে।"),
    paramsBn: { place: "জায়গার আইডি, যেমন 'u2433' (ওপরের “ইউনিয়ন খোঁজা” থেকে)। district-এর সাথে একসাথে নয়।", district: "জেলার কী বা নাম, যেমন 'dhaka', 'Sylhet', 'চট্টগ্রাম'। দুটোই না দিলে ৬৪ জেলা।" },
    example: { place: "u2433" },
    response: `{
  "source": "MET Norway (api.met.no), via Futels Climate",
  "fetched_at": "2026-12-22T03:30:12.000Z",
  "model_run": "2026-12-22T00:00:00Z",
  "units": "Temperatures in °C, rain in mm, wind in km/h. Days are Bangladesh calendar days.",
  "place": {
    "id": "u2433", "kind": "union", "en": "Nishanbaria", "bn": "নিশানবাড়ীয়া",
    "upazila": { "bn": "তালতলি", "en": "Taltali" },
    "district": "barguna", "lat": 21.9429, "lon": 90.0632, "height_m": 5
  },
  "district": { "key": "barguna", "en": "Barguna", "bn": "বরগুনা", "division": "barishal", "lat": 22.15, "lon": 90.13 },
  "now": { "temp": 20.1, "feels": 20.1, "humidity": 71, "wind": 15, "symbol": "partlycloudy_day", "condition": "partly" },
  "days": [
    { "date": "2026-12-23", "max": 23.2, "min": 14.5, "rain": 0, "wind": 18, "symbol": "partlycloudy_day", "condition": "partly" }
  ],
  "warnings": []
}`,
  },
  get_air_quality: {
    id: "air", group: "climate",
    title: w("Air quality", "বাতাসের মান"),
    summary: w("Daily average PM2.5 (µg/m³) for the coming days with a level from good to hazardous (US EPA 2024 scale). Data from the Copernicus Atmosphere Monitoring Service.", "সামনের দিনগুলোর গড় PM2.5 (µg/m³), ভালো থেকে বিপজ্জনক পর্যন্ত মাত্রাসহ (US EPA 2024 মাপকাঠি)। তথ্য Copernicus Atmosphere Monitoring Service-এর।"),
    paramsBn: { district: "জেলার কী বা নাম। না দিলে ৬৪ জেলা।" },
    example: { district: "dhaka" },
    response: `{
  "source": "Copernicus Atmosphere Monitoring Service (CAMS), via Futels Climate",
  "run": "2026-12-22T00:00:00Z",
  "fetched_at": "2026-12-22T06:10:40.000Z",
  "scale": {
    "levels": ["good", "moderate", "unhealthy_for_sensitive", "unhealthy", "very_unhealthy", "hazardous"],
    "upper_limits_ug_m3": [9, 35.4, 55.4, 125.4, 225.4]
  },
  "district": { "key": "dhaka", "en": "Dhaka", "bn": "ঢাকা" },
  "days": [
    { "date": "2026-12-22", "pm25": 142.6, "level": "very_unhealthy" }
  ]
}`,
  },
  check_scam: {
    id: "scam-check", group: "shield",
    title: w("Scam check", "প্রতারণা যাচাই"),
    summary: w("Checks an SMS, chat message or link for the signs of scams common in Bangladesh: fake bKash, Nagad and bank pages, PIN or OTP requests, prize and “wrong transfer” stories, hidden links. Returns safe, suspicious or dangerous with the reasons. The text is checked and not stored.", "এসএমএস, মেসেজ বা লিংকে বাংলাদেশে প্রচলিত প্রতারণার চিহ্ন খোঁজে: ভুয়া বিকাশ, নগদ বা ব্যাংকের পাতা, পিন বা ওটিপি চাওয়া, পুরস্কার আর “ভুল করে টাকা গেছে” গল্প, লুকানো লিংক। ফলাফল নিরাপদ, সন্দেহজনক বা বিপজ্জনক, কারণসহ। লেখা যাচাই হয়, জমা রাখা হয় না।"),
    paramsBn: { text: "যে মেসেজ বা লিংক যাচাই করবেন (৫,০০০ অক্ষর পর্যন্ত)।", lang: "কারণ আর পরামর্শের ভাষা। না দিলে 'en'।" },
    example: { text: "আপনার বিকাশ অ্যাকাউন্ট বন্ধ হবে, এখনই পিন দিন bkash-verify.xyz", lang: "bn" },
    response: `{
  "verdict": "dangerous",
  "score": 100,
  "links": ["bkash-verify.xyz"],
  "reasons": [
    {
      "id": "brand-in-host",
      "points": 60,
      "title": "ভুয়া বিকাশ ঠিকানা মনে হচ্ছে",
      "detail": "ঠিকানায় “বিকাশ” নামটা আছে, কিন্তু এটা বিকাশ-এর আসল ওয়েবসাইট নয় (আসল: bkash.com)।",
      "link": "bkash-verify.xyz"
    },
    { "id": "ask-secret", "points": 45, "title": "পিন, ওটিপি বা পাসওয়ার্ড চাওয়া হচ্ছে", "detail": "…" }
  ],
  "advice": ["লিংকে ক্লিক করবেন না, কোনো তথ্য দেবেন না।", "পিন বা ওটিপি কাউকে বলবেন না।"],
  "note": "এটা একটা সাহায্যকারী যাচাই, নিশ্চয়তা নয়।"
}`,
  },
  check_website_security: {
    id: "security-scan", group: "security",
    title: w("Website security check", "ওয়েবসাইট নিরাপত্তা যাচাই"),
    summary: w("Checks a public website from the outside: HTTPS and certificate, security headers, cookies, insecure content and email spoofing protection. Gives a score out of 100, a grade from A to F and what to fix. Takes a few seconds; the same site checked again within 5 minutes gets the saved answer.", "পাবলিক ওয়েবসাইট বাইরে থেকে যাচাই: HTTPS আর সার্টিফিকেট, সিকিউরিটি হেডার, কুকি, অনিরাপদ কনটেন্ট আর ইমেইল জালিয়াতি ঠেকানোর ব্যবস্থা। ১০০-র মধ্যে স্কোর, A থেকে F গ্রেড আর কী ঠিক করতে হবে। কয়েক সেকেন্ড লাগে; ৫ মিনিটের মধ্যে একই সাইট আবার যাচাই করলে আগের উত্তর আসে।"),
    paramsBn: { url: "ওয়েবসাইট, যেমন 'yourshop.com' বা 'https://yourshop.com'।", lang: "ফলাফলের ভাষা। না দিলে 'en'।" },
    example: { url: "example.com", lang: "en" },
    response: `{
  "host": "example.com",
  "final_url": "https://example.com/",
  "http_status": 200,
  "checked_at": "2026-12-22T06:12:03.000Z",
  "score": 72,
  "grade": "C",
  "checks": [
    {
      "id": "https",
      "group": "connection",
      "status": "pass",
      "title": "The site opens over HTTPS",
      "detail": "…"
    },
    {
      "id": "csp",
      "group": "headers",
      "status": "warn",
      "title": "There’s a Content Security Policy, but it allows inline scripts",
      "detail": "…",
      "fix": "…"
    }
  ]
}`,
  },
  search_books: {
    id: "books", group: "library",
    title: w("Search books", "বই খোঁজা"),
    summary: w("Searches books in Open Library: title, authors, year, cover and whether it can be read free online. 20 results a page.", "Open Library-তে বই খোঁজে: নাম, লেখক, সাল, প্রচ্ছদ আর অনলাইনে ফ্রি পড়া যায় কি না। প্রতি পাতায় ২০টা।"),
    paramsBn: { q: "যা খুঁজবেন, ১ থেকে ১২০ অক্ষর।", page: "ফলাফলের পাতা (প্রতি পাতায় ২০)। না দিলে ১।", free: "শুধু এখন ফ্রি পড়া যায় এমন বই।", bangla: "শুধু বাংলা বই।" },
    example: { q: "Rabindranath Tagore", free: true },
    response: `{
  "total": 214,
  "items": [
    {
      "key": "/works/OL1167825W",
      "title": "Gitanjali",
      "authors": ["Rabindranath Tagore"],
      "year": 1910,
      "cover": 8231856,
      "access": "public",
      "ia": "gitanjalisongof00tago",
      "languages": ["eng"]
    }
  ]
}`,
  },
  search_bangla_classics: {
    id: "bangla-classics", group: "library",
    title: w("Search Bangla classics", "বাংলা ক্লাসিক খোঁজা"),
    summary: w("Searches Bangla literature on Bangla Wikisource (Rabindranath, Nazrul, Bankim and others): titles with a short snippet.", "বাংলা উইকিসংকলনে বাংলা সাহিত্য খোঁজে (রবীন্দ্রনাথ, নজরুল, বঙ্কিম আর অন্যরা): নাম আর ছোট একটা অংশ।"),
    paramsBn: { q: "যা খুঁজবেন, ১ থেকে ১২০ অক্ষর।", page: "ফলাফলের পাতা। না দিলে ১।" },
    example: { q: "গীতাঞ্জলি" },
    response: `{
  "total": 41,
  "items": [
    { "title": "গীতাঞ্জলি", "snippet": "…" }
  ]
}`,
  },
  search_papers: {
    id: "papers", group: "library",
    title: w("Search research and theses", "গবেষণা আর থিসিস খোঁজা"),
    summary: w("Searches research papers, theses, books and reports in OpenAlex, with links to free copies when there are any. Can be limited to work by authors at Bangladeshi institutions.", "OpenAlex-এ গবেষণাপত্র, থিসিস, বই আর রিপোর্ট খোঁজে, ফ্রি কপি থাকলে তার লিংকসহ। শুধু বাংলাদেশের প্রতিষ্ঠানের লেখকদের কাজও খোঁজা যায়।"),
    paramsBn: { q: "যা খুঁজবেন, ১ থেকে ১২০ অক্ষর।", page: "ফলাফলের পাতা। না দিলে ১।", kind: "কোন ধরনের কাজ। না দিলে 'all'।", bangladesh: "শুধু বাংলাদেশের প্রতিষ্ঠানের লেখকদের কাজ।" },
    example: { q: "arsenic groundwater", bangladesh: true },
    response: `{
  "total": 1873,
  "items": [
    {
      "id": "W2049871234",
      "title": "Arsenic in groundwater of the Bengal delta",
      "authors": ["…"],
      "year": 2019,
      "type": "article",
      "where": "Science of The Total Environment",
      "pdf": null,
      "url": "https://doi.org/…"
    }
  ]
}`,
  },
  get_market_prices: {
    id: "market-prices", group: "agriculture",
    title: w("Today's market prices", "আজকের বাজারদর"),
    summary: w("Today's Dhaka retail and wholesale prices of rice, vegetables, fish, meat and other food from the Department of Agricultural Marketing (DAM), in taka, with the change since DAM's previous report. Names are in Bangla as DAM writes them.", "কৃষি বিপণন অধিদপ্তরের (DAM) আজকের ঢাকার খুচরা ও পাইকারি দাম: চাল, সবজি, মাছ, মাংস আর অন্যান্য খাবার, টাকায়, আগের রিপোর্টের তুলনায় পরিবর্তনসহ। নাম DAM যেভাবে লেখে সেভাবেই বাংলায়।"),
    paramsBn: {},
    example: {},
    response: `{
  "source": "কৃষি বিপণন অধিদপ্তর",
  "sourceUrl": "https://dam.gov.bd/",
  "area": "ঢাকা মহানগরী",
  "date": "2026-12-22",
  "fetchedAt": "2026-12-22T05:00:00.000Z",
  "retail": [
    { "name": "চাল স্বর্না-মোটা", "unit": "প্রতি কেজি", "low": 52, "high": 55, "change": 0 },
    { "name": "সবজি - আলু", "unit": "প্রতি কেজি", "low": 25, "high": 30, "change": -8.33 }
  ],
  "wholesale": [
    { "name": "চাল স্বর্না-মোটা", "unit": "প্রতি কেজি", "low": 48, "high": 50, "change": 0 }
  ]
}`,
  },
};

const GROUPS: { key: EndpointDoc["group"]; name: string }[] = [
  { key: "climate", name: "Futels Climate" },
  { key: "shield", name: "Futels Shield" },
  { key: "security", name: "Futels Security" },
  { key: "library", name: "Futels Library" },
  { key: "agriculture", name: "Futels Agriculture" },
];

// ---------- request samples, made from the endpoint's method, path and example ----------

const KEY_ENV = "FUTELS_API_KEY";

function requestSamples(op: Operation, example: Record<string, string | boolean>): Sample[] {
  const [method, rawPath] = PATHS[op.tool].split(" ");
  const path = rawPath.replace(/\?.*$/, "");
  const url = `${ORIGIN}${path}`;
  const entries = Object.entries(example);
  const asText = Object.fromEntries(entries.map(([k, v]) => [k, String(v)]));
  const json = JSON.stringify(example);
  const pretty = JSON.stringify(example, null, 2);

  if (method === "GET") {
    const curl = [`curl -G ${url}`, `  -H "Authorization: Bearer $${KEY_ENV}"`, ...entries.map(([k, v]) => `  --data-urlencode "${k}=${v}"`)].join(" \\\n");
    const qs = entries.length ? ` + "?" + new URLSearchParams(${JSON.stringify(asText).replace(/"(\w+)":/g, "$1: ").replace(/,/g, ", ")})` : "";
    const js = `const res = await fetch("${url}"${qs}, {
  headers: { Authorization: \`Bearer \${process.env.${KEY_ENV}}\` },
});
const data = await res.json();`;
    const py = `import os, requests

res = requests.get(
    "${url}",${entries.length ? `\n    params=${JSON.stringify(asText).replace(/,"/g, ', "').replace(/":/g, '": ')},` : ""}
    headers={"Authorization": f"Bearer {os.environ['${KEY_ENV}']}"},
)
data = res.json()`;
    return [sample("cURL", "shell", curl), sample("JavaScript", "js", js), sample("Python", "python", py)];
  }

  const curl = `curl ${url} \\
  -H "Authorization: Bearer $${KEY_ENV}" \\
  -H "Content-Type: application/json" \\
  -d '${json}'`;
  const js = `const res = await fetch("${url}", {
  method: "POST",
  headers: {
    Authorization: \`Bearer \${process.env.${KEY_ENV}}\`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify(${pretty.replace(/"(\w+)":/g, "$1:").replace(/\n/g, "\n  ")}),
});
const data = await res.json();`;
  const py = `import os, requests

res = requests.post(
    "${url}",
    json=${pretty.replace(/\btrue\b/g, "True").replace(/\bfalse\b/g, "False").replace(/\n/g, "\n    ")},
    headers={"Authorization": f"Bearer {os.environ['${KEY_ENV}']}"},
)
data = res.json()`;
  return [sample("cURL", "shell", curl), sample("JavaScript", "js", js), sample("Python", "python", py)];
}

type Param = { name: string; type: string; required: boolean; description: string; values?: string[] };

function paramsOf(op: Operation): Param[] {
  const required = new Set(op.input.required ?? []);
  return Object.entries(op.input.properties).map(([name, raw]) => {
    const schema = raw as { type?: string; description?: string; enum?: string[]; minimum?: number; maximum?: number };
    const type = schema.type === "integer" ? "integer" : schema.type === "boolean" ? "boolean" : "string";
    return { name, type, required: required.has(name), description: schema.description ?? "", values: schema.enum };
  });
}

// ---------- the rest of the reference ----------

const ERRORS: [string, string, Words][] = [
  ["400", "bad_parameter", w("A parameter has the wrong type or value. The message names it.", "কোনো প্যারামিটারের ধরন বা মান ভুল। মেসেজে নাম বলা থাকে।")],
  ["400", "missing_parameter", w("A required parameter is missing.", "দরকারি কোনো প্যারামিটার নেই।")],
  ["400", "unknown_parameter", w("A parameter the endpoint doesn't take (often a typo).", "এমন প্যারামিটার যা এই ঠিকানা নেয় না (প্রায়ই বানান ভুল)।")],
  ["400", "unknown_district", w("No district by that key or name.", "এই কী বা নামে কোনো জেলা নেই।")],
  ["400", "bad_json", w("The POST body isn't valid JSON, or is over 20 KB.", "POST বডি সঠিক JSON নয়, বা ২০ KB-র বেশি।")],
  ["401", "missing_key", w("No API key was sent.", "API কী পাঠানো হয়নি।")],
  ["401", "invalid_key", w("The key doesn't exist or isn't a Futels key.", "কী-টা নেই বা Futels-এর কী নয়।")],
  ["403", "key_disabled", w("The key has been turned off.", "কী বন্ধ করা হয়েছে।")],
  ["403", "plan_expired", w("The paid period for the key has ended.", "কী-এর পেইড সময় শেষ।")],
  ["429", "too_fast", w("More calls a second than the plan allows. Wait for Retry-After (1 second).", "প্ল্যানের চেয়ে সেকেন্ডে বেশি কল। Retry-After (১ সেকেন্ড) অপেক্ষা করুন।")],
  ["429", "daily_limit", w("Today's units are used up. They start again at midnight, Bangladesh time.", "আজকের ইউনিট শেষ। বাংলাদেশ সময় রাত ১২টায় আবার শুরু হয়।")],
  ["422 / 504", "unreachable, timeout", w("Website security check only: the site couldn't be reached or was too slow.", "শুধু ওয়েবসাইট যাচাইয়ে: সাইটে পৌঁছানো যায়নি বা খুব দেরি করেছে।")],
  ["502 / 503", "upstream_failed, unavailable", w("A data source didn't answer. Try again shortly.", "কোনো তথ্যের উৎস সাড়া দেয়নি। একটু পরে আবার চেষ্টা করুন।")],
];

const HEADERS: [string, Words][] = [
  ["X-RateLimit-Limit", w("Your plan's units a day.", "আপনার প্ল্যানে দিনে কত ইউনিট।")],
  ["X-RateLimit-Remaining", w("Units left today, after this call.", "এই কলের পর আজ কত ইউনিট বাকি।")],
  ["X-RateLimit-Reset", w("When the count starts again (Unix seconds; midnight Bangladesh time).", "কখন আবার শুরু হবে (Unix সেকেন্ড; বাংলাদেশ সময় রাত ১২টা)।")],
  ["Retry-After", w("On 429 answers: seconds to wait before trying again.", "429 উত্তরে: আবার চেষ্টার আগে কত সেকেন্ড অপেক্ষা।")],
];

const EMBED_OPTIONS: [string, string, string, Words][] = [
  ["place", "string", "–", w("A union's, paurashava's or city area's id, e.g. u2433. Choose yours on the Developers page.", "ইউনিয়ন, পৌরসভা বা শহরের এলাকার আইডি, যেমন u2433। ডেভেলপার পাতায় নিজেরটা বেছে নিন।")],
  ["district", "string", "dhaka", w("District key, e.g. sylhet, chattogram, coxsbazar, for its town. Not together with place.", "জেলার কী, যেমন sylhet, chattogram, coxsbazar; জেলা শহরের আবহাওয়া দেখায়। place-এর সাথে একসাথে নয়।")],
  ["lang", "bn | en", "bn", w("Language of the box.", "বক্সের ভাষা।")],
  ["theme", "light | dark", "light", w("Colours to match your site.", "আপনার সাইটের সাথে মিলিয়ে রং।")],
  ["days", "0 – 6", "4", w("How many coming days to show.", "সামনের কতদিন দেখাবে।")],
];

const CHANGELOG: [string, Words][] = [
  ["2026-12-22", w("Weather for every union, paurashava and city area: the new place parameter on the forecast, a place search, and place in the weather box and the WordPress shortcode. The forecast's now is worked out for the minute you ask, and the weather box keeps itself up to date.", "প্রতিটা ইউনিয়ন, পৌরসভা আর শহরের এলাকার আবহাওয়া: পূর্বাভাসে নতুন place, জায়গা খোঁজার ঠিকানা, আর আবহাওয়ার বক্স ও WordPress শর্টকোডেও place। পূর্বাভাসের now এখন ঠিক যে মিনিটে চাইছেন সেই সময়ের, আর আবহাওয়ার বক্স নিজে থেকেই নতুন তথ্য দেখায়।")],
  ["2026-12-22", w("New documentation with request samples in cURL, JavaScript and Python.", "নতুন ডকুমেন্টেশন, cURL, JavaScript আর Python-এ রিকোয়েস্টের নমুনাসহ।")],
  ["2026-12-19", w("“Sign in with Futels” (OAuth) for the AI connector, so ChatGPT and claude.ai can connect without a pasted key.", "AI কানেক্টরের জন্য “Sign in with Futels” (OAuth), যাতে ChatGPT আর claude.ai কী পেস্ট না করেই যুক্ত হতে পারে।")],
  ["2026-12-18", w("Futels API v1: Climate, Shield, Security, Library and Agriculture endpoints, the AI connector, the weather box, and the WordPress and Chrome plugins.", "Futels API v1: Climate, Shield, Security, Library আর Agriculture-এর ঠিকানা, AI কানেক্টর, আবহাওয়ার বক্স, আর WordPress ও Chrome প্লাগইন।")],
];

// ---------- page ----------

function Table({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="doc-table-wrap">
      <table className="doc-table">
        <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

export function DeveloperDocsPage({ lang }: { lang: Lang }) {
  const bn = lang === "bn";
  const t = (words: Words) => (bn ? words.bn : words.en);
  const to = (path: string) => href(lang, path);
  const copy = { copyLabel: bn ? "কপি" : "Copy", copiedLabel: bn ? "কপি হয়েছে" : "Copied" };
  const one = (label: string, codeLang: CodeLang, code: string, title?: string) => <CodeBlock samples={[sample(label, codeLang, code)]} title={title} {...copy} />;

  const endpoints = OPERATIONS.map((op) => ({ op, doc: DOCS[op.tool] })).filter((e) => e.doc);

  const groups: NavGroup[] = [
    {
      title: bn ? "শুরু" : "Get started",
      items: [
        { id: "introduction", label: bn ? "পরিচিতি" : "Introduction" },
        { id: "quickstart", label: bn ? "৫ মিনিটে শুরু" : "Quickstart" },
        { id: "authentication", label: bn ? "অথেন্টিকেশন" : "Authentication" },
        { id: "units-and-limits", label: bn ? "ইউনিট ও সীমা" : "Units and limits" },
        { id: "errors", label: bn ? "ভুলের উত্তর" : "Errors" },
      ],
    },
    ...GROUPS.map((g) => ({
      title: g.name,
      items: endpoints.filter((e) => e.doc.group === g.key).map((e) => ({ id: e.doc.id, label: t(e.doc.title), method: PATHS[e.op.tool].split(" ")[0] })),
    })),
    { title: bn ? "অ্যাকাউন্ট" : "Account", items: [{ id: "usage", label: bn ? "ব্যবহার" : "Usage", method: "GET" }] },
    {
      title: bn ? "AI আর প্লাগইন" : "AI and plugins",
      items: [
        { id: "mcp", label: bn ? "AI কানেক্টর (MCP)" : "AI connector (MCP)" },
        { id: "oauth", label: "Sign in with Futels" },
        { id: "embed", label: bn ? "আবহাওয়ার বক্স" : "Weather box" },
        { id: "plugins", label: bn ? "WordPress ও Chrome" : "WordPress and Chrome" },
      ],
    },
    { title: bn ? "আরও" : "More", items: [{ id: "changelog", label: bn ? "পরিবর্তনের তালিকা" : "Changelog" }] },
  ];

  const usageSamples = [
    sample("cURL", "shell", `curl ${ORIGIN}/api/v1/usage \\\n  -H "Authorization: Bearer $${KEY_ENV}"`),
    sample("JavaScript", "js", `const res = await fetch("${ORIGIN}/api/v1/usage", {\n  headers: { Authorization: \`Bearer \${process.env.${KEY_ENV}}\` },\n});\nconst usage = await res.json();`),
    sample("Python", "python", `import os, requests\n\nres = requests.get(\n    "${ORIGIN}/api/v1/usage",\n    headers={"Authorization": f"Bearer {os.environ['${KEY_ENV}']}"},\n)\nusage = res.json()`),
  ];

  return (
    <div className="futels-marketing futels-docs" lang={lang}>
      <SiteNav lang={lang} />
      <div className="doc-shell">
        <DocsNav groups={groups} words={{ filter: bn ? "খুঁজুন" : "Search the docs", none: bn ? "কিছু পাওয়া যায়নি" : "Nothing found", menu: bn ? "এই পাতায়" : "On this page" }} />

        <main className="doc-main" id="top">
          {/* ---------- introduction ---------- */}
          <section id="introduction" className="doc-section doc-intro">
            <p className="doc-eyebrow">Futels API · v1</p>
            <h1>{bn ? "Futels API ডকুমেন্টেশন" : "Futels API documentation"}</h1>
            <p className="doc-lede">
              {bn
                ? "এক কী দিয়ে বাংলাদেশের প্রতিটা ইউনিয়নের আবহাওয়া, ৬৪ জেলার বাতাসের মান, এসএমএস আর লিংকের প্রতারণা যাচাই, ওয়েবসাইট নিরাপত্তা, বই ও গবেষণা খোঁজা আর আজকের বাজারদর। সহজ REST, উত্তর JSON-এ, বাংলা ও ইংরেজিতে।"
                : "One key for the weather in every union of Bangladesh, air quality in its 64 districts, SMS and link scam checks, website security checks, book and research search, and today's food prices. Plain REST, JSON answers, in Bangla and English."}
            </p>
            <div className="doc-facts">
              <div><span>{bn ? "মূল ঠিকানা" : "Base URL"}</span><code>{ORIGIN}/api/v1</code></div>
              <div><span>{bn ? "ফরম্যাট" : "Format"}</span><code>JSON · UTF-8</code></div>
              <div><span>{bn ? "অথেন্টিকেশন" : "Auth"}</span><code>Bearer ftl_live_…</code></div>
            </div>
            <div className="doc-cards">
              <a href="#quickstart"><strong>{bn ? "৫ মিনিটে শুরু" : "Quickstart"}</strong><span>{bn ? "প্রথম কল করুন" : "Make your first call"}</span></a>
              <a href="#weather"><strong>{bn ? "API রেফারেন্স" : "API reference"}</strong><span>{bn ? "সব ঠিকানা আর উত্তর" : "Every endpoint and answer"}</span></a>
              <a href="#mcp"><strong>{bn ? "AI কানেক্টর" : "AI connector"}</strong><span>ChatGPT, Claude, Cursor</span></a>
              <a href={to("/developers")}><strong>{bn ? "প্ল্যান ও দাম" : "Plans and prices"}</strong><span>{bn ? "কী কিনুন" : "Get a key"}</span></a>
            </div>
          </section>

          {/* ---------- quickstart ---------- */}
          <section id="quickstart" className="doc-section">
            <h2>{bn ? "৫ মিনিটে শুরু" : "Quickstart"}</h2>
            <ol className="doc-steps">
              <li>
                <h3>{bn ? "একটা কী নিন" : "Get a key"}</h3>
                <p>
                  {bn ? "API শুধু পেইড প্ল্যানে। " : "The API comes with a paid plan. "}
                  <a href={to("/contact?topic=api")}>{bn ? "কিনতে চাই লিখুন" : "Ask to buy a key"}</a>
                  {bn ? "; টাকা পৌঁছালে ইমেইলে কী আসবে, দেখতে এরকম: " : "; it arrives by email once the payment is in, and looks like "}
                  <code>ftl_live_…</code>.
                </p>
              </li>
              <li>
                <h3>{bn ? "কী-টা এনভায়রনমেন্টে রাখুন" : "Keep it in an environment variable"}</h3>
                <p>{bn ? "কোডে সরাসরি লিখবেন না, গিটহাবেও না।" : "Never write it into code or commit it."}</p>
                {one("Shell", "shell", `export ${KEY_ENV}="ftl_live_your_key_here"`)}
              </li>
              <li>
                <h3>{bn ? "প্রথম কল করুন" : "Make your first call"}</h3>
                <p>{bn ? "সিলেটের আবহাওয়া:" : "Sylhet's weather:"}</p>
                <CodeBlock samples={requestSamples(OPERATIONS.find((o) => o.tool === "get_weather")!, { district: "sylhet" })} {...copy} />
              </li>
            </ol>
          </section>

          {/* ---------- authentication ---------- */}
          <section id="authentication" className="doc-section">
            <h2>{bn ? "অথেন্টিকেশন" : "Authentication"}</h2>
            <p>
              {bn ? "প্রতিটা রিকোয়েস্টে কী পাঠান " : "Send your key with every request in the "}<code>Authorization</code>{bn ? " হেডারে, " : " header as a "}<code>Bearer</code>
              {bn ? " টোকেন হিসেবে। চাইলে " : " token. "}<code>X-API-Key</code>{bn ? " হেডারও চলে।" : " works too."}
            </p>
            {one("HTTP", "text", `Authorization: Bearer ftl_live_your_key_here\n# or\nX-API-Key: ftl_live_your_key_here`, bn ? "হেডার" : "Headers")}
            <div className="doc-callout">
              <strong>{bn ? "কী গোপন রাখুন" : "Keep your key secret"}</strong>
              <p>{bn ? "নিজের সার্ভার থেকে কল করুন। ব্রাউজারের কোড, মোবাইল অ্যাপ বা পাবলিক রিপোতে কী রাখলে যে কেউ আপনার ইউনিট খরচ করতে পারবে। কী ফাঁস হলে আমাদের জানান, আমরা বন্ধ করে নতুন কী দেবো।" : "Call the API from your own server. A key in browser code, a mobile app or a public repository lets anyone spend your units. If a key leaks, tell us and we'll turn it off and send a new one."}</p>
            </div>
          </section>

          {/* ---------- units ---------- */}
          <section id="units-and-limits" className="doc-section">
            <h2>{bn ? "ইউনিট ও সীমা" : "Units and limits"}</h2>
            <p>
              {bn
                ? `প্রতিটা কল ${num(COST.basic, true)} ইউনিট, ওয়েবসাইট নিরাপত্তা যাচাই ${num(COST.securityScan, true)} ইউনিট। ইউনিট প্রতিদিন বাংলাদেশ সময় রাত ১২টায় নতুন করে শুরু হয়। ভুল রিকোয়েস্ট (4xx) আর উৎসের সমস্যায় (5xx) ইউনিট কাটা হয় না।`
                : `Each call costs ${COST.basic} unit; a website security check costs ${COST.securityScan}. Units start again every midnight, Bangladesh time. Bad requests (4xx) and source failures (5xx) cost nothing.`}
            </p>
            <Table
              head={[bn ? "প্ল্যান" : "Plan", bn ? "দিনে ইউনিট" : "Units a day", bn ? "সেকেন্ডে কল" : "Calls a second"]}
              rows={API_PLANS.map((p) => [<strong key="n">{bn ? p.nameBn : p.name}</strong>, num(p.daily, bn), num(p.perSecond, bn)])}
            />
            <p>{bn ? "প্রতিটা উত্তরে এই হেডারগুলো থাকে:" : "Every answer carries these headers:"}</p>
            <Table head={[bn ? "হেডার" : "Header", bn ? "মানে" : "Meaning"]} rows={HEADERS.map(([h, d]) => [<code key="h">{h}</code>, t(d)])} />
          </section>

          {/* ---------- errors ---------- */}
          <section id="errors" className="doc-section">
            <h2>{bn ? "ভুলের উত্তর" : "Errors"}</h2>
            <p>{bn ? "ভুল হলে HTTP স্ট্যাটাস আর এই আকারের JSON আসে। code দেখে প্রোগ্রামে সিদ্ধান্ত নিন; message মানুষের পড়ার জন্য।" : "Errors come with an HTTP status and JSON in this shape. Branch on code in your program; message is for people."}</p>
            {one("JSON", "json", `{\n  "error": {\n    "code": "daily_limit",\n    "message": "Today's 2,000 units are used up. The count starts again at midnight Bangladesh time, or move to a bigger plan.",\n    "docs": "${ORIGIN}/developers/docs#errors"\n  }\n}`, bn ? "ভুলের উত্তর" : "Error answer")}
            <Table head={["HTTP", "code", bn ? "মানে" : "Meaning"]} rows={ERRORS.map(([s, c, d]) => [<span key="s" className="doc-status">{s}</span>, <code key="c">{c}</code>, t(d)])} />
          </section>

          {/* ---------- endpoints ---------- */}
          {GROUPS.map((g) => (
            <div key={g.key} className="doc-group">
              <p className="doc-group-title">{g.name}</p>
              {endpoints.filter((e) => e.doc.group === g.key).map(({ op, doc }) => {
                const [method, rawPath] = PATHS[op.tool].split(" ");
                const path = rawPath.replace(/\?.*$/, "");
                const params = paramsOf(op);
                return (
                  <section key={op.tool} id={doc.id} className="doc-section doc-endpoint">
                    <div className="doc-endpoint-text">
                      <h2>{t(doc.title)}</h2>
                      <p className="doc-route"><span className={`doc-method doc-method-${method.toLowerCase()}`}>{method}</span><code>{path}</code></p>
                      <p>{t(doc.summary)}</p>
                      <p className="doc-meta">
                        <span>{bn ? "খরচ" : "Cost"}: <strong>{bn ? `${num(op.units, true)} ইউনিট` : `${op.units} unit${op.units === 1 ? "" : "s"}`}</strong></span>
                        <span>{bn ? "AI টুল" : "AI tool"}: <code>{op.tool}</code></span>
                      </p>
                      <h3>{method === "GET" ? (bn ? "কোয়েরি প্যারামিটার" : "Query parameters") : (bn ? "বডি প্যারামিটার (JSON)" : "Body parameters (JSON)")}</h3>
                      {params.length === 0 ? (
                        <p className="doc-none">{bn ? "কোনো প্যারামিটার নেই।" : "No parameters."}</p>
                      ) : (
                        <dl className="doc-params">
                          {params.map((p) => (
                            <div key={p.name}>
                              <dt>
                                <code>{p.name}</code>
                                <span className="doc-type">{p.type}</span>
                                {p.required ? <span className="doc-req">{bn ? "দরকারি" : "required"}</span> : <span className="doc-opt">{bn ? "ঐচ্ছিক" : "optional"}</span>}
                              </dt>
                              <dd>
                                {bn ? doc.paramsBn[p.name] ?? p.description : p.description}
                                {p.values && <span className="doc-values">{p.values.map((v) => <code key={v}>{v}</code>)}</span>}
                              </dd>
                            </div>
                          ))}
                        </dl>
                      )}
                    </div>
                    <div className="doc-endpoint-code">
                      <CodeBlock samples={requestSamples(op, doc.example)} title={bn ? "রিকোয়েস্ট" : "Request"} {...copy} />
                      {one("JSON", "json", doc.response, bn ? "উত্তরের নমুনা (ছোট করে)" : "Example response (shortened)")}
                    </div>
                  </section>
                );
              })}
            </div>
          ))}

          {/* ---------- usage ---------- */}
          <div className="doc-group">
            <p className="doc-group-title">{bn ? "অ্যাকাউন্ট" : "Account"}</p>
            <section id="usage" className="doc-section doc-endpoint">
              <div className="doc-endpoint-text">
                <h2>{bn ? "ব্যবহার" : "Usage"}</h2>
                <p className="doc-route"><span className="doc-method doc-method-get">GET</span><code>/api/v1/usage</code></p>
                <p>{bn ? "আপনার কী-এর প্ল্যান, পেইড সময় কবে শেষ, আজ কত ইউনিট খরচ হয়েছে ও কত বাকি, আর গত ৩০ দিনের হিসাব। এই কল ফ্রি (০ ইউনিট)।" : "Your key's plan, when the paid period ends, units used and left today, and the last 30 days. This call is free (0 units)."}</p>
                <p className="doc-none">{bn ? "কোনো প্যারামিটার নেই।" : "No parameters."}</p>
              </div>
              <div className="doc-endpoint-code">
                <CodeBlock samples={usageSamples} title={bn ? "রিকোয়েস্ট" : "Request"} {...copy} />
                {one("JSON", "json", `{\n  "plan": { "id": "growth", "name": "Growth", "units_per_day": 20000, "calls_per_second": 15 },\n  "paid_until": "2027-01-18T15:00:00.000Z",\n  "today": { "day": "2026-12-22", "units": 1284, "remaining": 18716, "resets_at": "2026-12-22T18:00:00.000Z" },\n  "last_30_days": [\n    { "day": "2026-12-22", "units": 1284, "calls": 1240 }\n  ]\n}`, bn ? "উত্তর" : "Response")}
              </div>
            </section>
          </div>

          {/* ---------- MCP ---------- */}
          <section id="mcp" className="doc-section">
            <h2>{bn ? "AI কানেক্টর (MCP)" : "AI connector (MCP)"}</h2>
            <p>
              {bn ? "Futels একটা রিমোট MCP সার্ভার (Streamable HTTP): " : "Futels is a remote MCP server (Streamable HTTP) at "}<code>{ORIGIN}/api/mcp</code>.{" "}
              {bn ? "যুক্ত করলে AI নিজেই ঠিক টুল বেছে নেয়, যেমন “কাল সিলেটে বৃষ্টি হবে?” বা “এই এসএমএসটা কি প্রতারণা?”। প্রতিটা টুল REST-এর সমান ইউনিট খরচ করে।" : "Once it's added, the AI picks the right tool itself when asked “Will it rain in Sylhet tomorrow?” or “Is this SMS a scam?”. Each tool costs the same units as its REST endpoint."}
            </p>
            <h3>{bn ? "হেডার দেওয়া যায় এমন অ্যাপ" : "Apps that take a header"}</h3>
            <p>{bn ? "Claude Code, Claude Desktop, Cursor, VS Code আর নিজের এজেন্টে সরাসরি API কী দিন:" : "Claude Code, Claude Desktop, Cursor, VS Code and your own agents take the API key directly:"}</p>
            <CodeBlock
              samples={[
                sample("Claude Code", "shell", `claude mcp add --transport http futels ${ORIGIN}/api/mcp \\\n  --header "Authorization: Bearer $${KEY_ENV}"`),
                sample("Cursor / VS Code (JSON)", "json", `{\n  "mcpServers": {\n    "futels": {\n      "type": "http",\n      "url": "${ORIGIN}/api/mcp",\n      "headers": { "Authorization": "Bearer ftl_live_your_key_here" }\n    }\n  }\n}`),
              ]}
              {...copy}
            />
            <h3>{bn ? "টুলের তালিকা" : "Tools"}</h3>
            <Table head={[bn ? "টুল" : "Tool", bn ? "একই কাজের REST ঠিকানা" : "Same as", bn ? "ইউনিট" : "Units"]} rows={endpoints.map(({ op, doc }) => [<code key="t">{op.tool}</code>, <a key="a" href={`#${doc.id}`}>{PATHS[op.tool].replace(/\?.*$/, "")}</a>, num(op.units, bn)])} />
          </section>

          <section id="oauth" className="doc-section">
            <h2>Sign in with Futels</h2>
            <p>{bn ? "ChatGPT আর claude.ai-এর মতো অ্যাপ হেডার নিতে পারে না, তাই সেখানে Futels অ্যাকাউন্টে লগইন করে যুক্ত হয় (OAuth 2.1)। কী কপি-পেস্ট করতে হয় না।" : "Apps like ChatGPT and claude.ai can't take a header, so they connect by signing in to your Futels account (OAuth 2.1). There's no key to paste."}</p>
            <ol className="doc-list">
              <li>{bn ? "claude.ai-তে Settings › Connectors › Add custom connector; ChatGPT-তে Settings › Apps & Connectors (Developer mode চালু করে)।" : "In claude.ai: Settings › Connectors › Add custom connector. In ChatGPT: Settings › Apps & Connectors, with Developer mode on."}</li>
              <li>{bn ? "ঠিকানা দিন " : "Enter "}<code>{ORIGIN}/api/mcp</code>.</li>
              <li>{bn ? "Futels-এর পাতা খুলবে: যে ইমেইলে কী বানানো হয়েছে সেটা দিয়ে লগইন করুন, কোন কী ব্যবহার হবে বেছে নিন, “Allow” চাপুন।" : "A Futels page opens: sign in with the email address your key was made for, pick which key to use, and choose “Allow”."}</li>
            </ol>
            <p>{bn ? "অ্যাপের কল ওই কী-এর ইউনিট থেকে কাটা হয়। বন্ধ করতে অ্যাপ থেকে কানেক্টর সরান; কী বন্ধ বা মুছে দিলেও বন্ধ হয়ে যায়।" : "The app's calls use that key's units. To disconnect, remove the connector in the app; turning the key off or deleting it ends it too."}</p>
            <details className="doc-details">
              <summary>{bn ? "নিজের MCP ক্লায়েন্ট বানালে: OAuth-এর ঠিকানাগুলো" : "Building your own MCP client: the OAuth endpoints"}</summary>
              <Table
                head={[bn ? "কাজ" : "Purpose", bn ? "ঠিকানা" : "Endpoint"]}
                rows={[
                  [bn ? "রিসোর্স মেটাডেটা (RFC 9728)" : "Resource metadata (RFC 9728)", <code key="1">/.well-known/oauth-protected-resource</code>],
                  [bn ? "সার্ভার মেটাডেটা (RFC 8414)" : "Server metadata (RFC 8414)", <code key="2">/.well-known/oauth-authorization-server</code>],
                  [bn ? "ক্লায়েন্ট রেজিস্ট্রেশন (RFC 7591)" : "Client registration (RFC 7591)", <code key="3">POST /oauth/register</code>],
                  [bn ? "অনুমতি" : "Authorization", <code key="4">GET /oauth/authorize</code>],
                  [bn ? "টোকেন" : "Token", <code key="5">POST /oauth/token</code>],
                  [bn ? "টোকেন বাতিল (RFC 7009)" : "Revocation (RFC 7009)", <code key="6">POST /oauth/revoke</code>],
                ]}
              />
              <p>{bn ? "শুধু authorization_code (PKCE S256 বাধ্যতামূলক) আর refresh_token। অ্যাক্সেস টোকেন ১ ঘণ্টা, রিফ্রেশ টোকেন ৬০ দিন এবং একবারই চলে।" : "authorization_code (PKCE S256 required) and refresh_token only. Access tokens last 1 hour; refresh tokens last 60 days and work once."}</p>
            </details>
          </section>

          {/* ---------- embed + plugins ---------- */}
          <section id="embed" className="doc-section">
            <h2>{bn ? "আবহাওয়ার বক্স" : "Weather box"}</h2>
            <p>
              {bn ? "যেকোনো ওয়েবসাইটে ফ্রি, কোনো কী লাগে না। " : "Free on any website, no key needed. "}
              <a href={`${to("/developers")}#weather-box`}>{bn ? "নিজের ইউনিয়ন বেছে নিয়ে কোড বানান" : "Choose your union and get the code"}</a>
              {bn ? ", বা নিচের কোড বদলে নিন। বক্সটা প্রতি ১০ মিনিটে নিজে থেকেই নতুন তথ্য আনে।" : ", or change the code below. The box fetches the latest by itself every 10 minutes."}
            </p>
            {one("HTML", "html", `<iframe src="${ORIGIN}/embed/climate?place=u2433&lang=bn&days=4"\n  title="আবহাওয়া: Futels Climate" loading="lazy"\n  style="width:100%;max-width:440px;height:232px;border:0;border-radius:20px"></iframe>`)}
            <Table head={[bn ? "অপশন" : "Option", bn ? "মান" : "Values", bn ? "না দিলে" : "Default", bn ? "মানে" : "Meaning"]} rows={EMBED_OPTIONS.map(([o, v, d, m]) => [<code key="o">{o}</code>, <code key="v">{v}</code>, <code key="d">{d}</code>, t(m)])} />
            <iframe className="doc-embed" src={`/embed/climate?place=u2433&lang=${lang}&days=4`} title={bn ? "আবহাওয়ার বক্সের নমুনা" : "Weather box preview"} loading="lazy" />
          </section>

          <section id="plugins" className="doc-section">
            <h2>{bn ? "WordPress ও Chrome" : "WordPress and Chrome"}</h2>
            <h3>WordPress</h3>
            <p>{bn ? "প্লাগইন নামিয়ে Plugins › Add New › Upload দিয়ে চালু করুন। প্রতারণা যাচাইয়ের জন্য Settings › Futels-এ API কী দিন (কী আপনার সার্ভারেই থাকে, পাঠকরা দেখে না)।" : "Download the plugin and install it with Plugins › Add New › Upload. For the scam check, add your API key in Settings › Futels (it stays on your server; readers never see it)."}</p>
            {one(bn ? "শর্টকোড" : "Shortcodes", "text", `[futels_climate place="u2433" lang="bn" days="4"]\n[futels_climate district="sylhet" lang="bn" days="4"]\n[futels_scam_check lang="bn"]`)}
            <p><a className="doc-link" href="/plugins/futels-wordpress.zip" download>{bn ? "WordPress প্লাগইন নামান (.zip)" : "Download the WordPress plugin (.zip)"}</a></p>
            <h3>Chrome</h3>
            <p>{bn ? "Futels Shield এক্সটেনশন: যেকোনো লিংকে রাইট-ক্লিক করে বা মেসেজ পেস্ট করে প্রতারণা যাচাই, আর আপনার ইউনিয়নের আবহাওয়া। যাচাই কম্পিউটারেই হয়। ফ্রি, কী লাগে না।" : "The Futels Shield extension: right-click any link or paste a message to check it for scams, plus your own union's weather. The check runs on your computer. Free, no key needed."}</p>
            <p><a className="doc-link" href="/plugins/futels-shield-chrome.zip" download>{bn ? "Chrome এক্সটেনশন নামান (.zip)" : "Download the Chrome extension (.zip)"}</a></p>
          </section>

          <section id="changelog" className="doc-section">
            <h2>{bn ? "পরিবর্তনের তালিকা" : "Changelog"}</h2>
            <ul className="doc-changelog">
              {CHANGELOG.map(([date, text]) => (
                <li key={date}><time dateTime={date}>{date}</time><p>{t(text)}</p></li>
              ))}
            </ul>
            <p className="doc-help">
              {bn ? "প্রশ্ন বা সমস্যা? " : "Questions or problems? "}
              <a href={to("/contact?topic=api")}>{bn ? "আমাদের লিখুন" : "Write to us"}</a>
              {bn ? "। যন্ত্রে পড়ার মতো তালিকা: " : ". Machine-readable index: "}
              <a href="/api/v1">/api/v1</a>
            </p>
          </section>
        </main>
      </div>
      <SiteFooter lang={lang} product="API" icon="futels-developer" />
    </div>
  );
}
