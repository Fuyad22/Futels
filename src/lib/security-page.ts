// The words on /futels-security (src/components/pages/futels-security.tsx and src/components/shop-front.tsx) and the
// small rules behind its report. The sentences about each problem come from the scanner itself (lib/security-scan.ts).
import type { Lang } from "@/lib/i18n-paths";
import type { Check, CheckGroup, CheckStatus } from "@/lib/security-scan";

export type Text = { en: string; bn: string };
type Found = { id: string; group: CheckGroup; status: CheckStatus };

// ───────────────────────────────────────────── five locks, one for each part of the check

export const LOCKS: { group: CheckGroup; name: Text; hint: Text; stands: Text }[] = [
  {
    group: "connection",
    name: { en: "Connection", bn: "সংযোগ" },
    hint: { en: "HTTPS and certificate", bn: "HTTPS আর সার্টিফিকেট" },
    stands: {
      en: "HTTPS, the certificate and when it expires, the TLS version, and whether http:// sends people to https://.",
      bn: "HTTPS, সার্টিফিকেট আর তার মেয়াদ, TLS ভার্সন, আর http:// দিয়ে ঢুকলে https://-এ পাঠায় কি না।",
    },
  },
  {
    group: "headers",
    name: { en: "Browser", bn: "ব্রাউজার" },
    hint: { en: "Safety settings", bn: "সুরক্ষার সেটিং" },
    stands: {
      en: "The settings that tell a browser to refuse injected scripts, clickjacking, file-type tricks and requests for the camera or location.",
      bn: "যে সেটিংগুলো থাকলে ব্রাউজার বাইরের স্ক্রিপ্ট, ক্লিকজ্যাকিং, ফাইলের ধরন নিয়ে চালাকি আর ক্যামেরা বা লোকেশন চাওয়া আটকায়।",
    },
  },
  {
    group: "content",
    name: { en: "Page", bn: "পেজ" },
    hint: { en: "Files and forms", bn: "ফাইল আর ফর্ম" },
    stands: {
      en: "Insecure http:// files and forms, code loaded from other websites, and a contact for reporting holes.",
      bn: "অনিরাপদ http:// ফাইল আর ফর্ম, অন্য ওয়েবসাইট থেকে আনা কোড, আর ফাঁক জানানোর জন্য যোগাযোগের ঠিকানা।",
    },
  },
  {
    group: "cookies",
    name: { en: "Cookies", bn: "কুকি" },
    hint: { en: "Who can read them", bn: "কে পড়তে পারে" },
    stands: {
      en: "Whether cookies are limited to HTTPS and kept away from other sites.",
      bn: "কুকিগুলো শুধু HTTPS-এ চলে কি না, আর অন্য সাইট থেকে দূরে থাকে কি না।",
    },
  },
  {
    group: "email",
    name: { en: "Email", bn: "ইমেইল" },
    hint: { en: "Fakes in your name", bn: "আপনার নামে ভুয়া মেইল" },
    stands: {
      en: "SPF and DMARC, which stop people sending fake email in your name.",
      bn: "SPF আর DMARC, যা আপনার নামে ভুয়া ইমেইল পাঠানো আটকায়।",
    },
  },
];

export type LockState = "shut" | "loose" | "open";

export const LOCK_STATES: Record<LockState, Text> = {
  shut: { en: "Holds", bn: "ঠিকমতো বন্ধ" },
  loose: { en: "Not quite shut", bn: "পুরো লাগেনি" },
  open: { en: "Open", bn: "খোলা" },
};

export const stateOf = (status: CheckStatus): LockState => (status === "fail" ? "open" : status === "warn" ? "loose" : "shut");
export const needsWork = (check: { status: CheckStatus }) => check.status === "fail" || check.status === "warn";

/** One lock, from the checks behind it: a problem leaves it open, something to improve leaves it not quite shut. */
export function lockOf(checks: Found[], group: CheckGroup): { state: LockState; toFix: number; nothing: boolean } {
  const own = checks.filter((c) => c.group === group);
  return {
    state: own.some((c) => c.status === "fail") ? "open" : own.some((c) => c.status === "warn") ? "loose" : "shut",
    toFix: own.filter(needsWork).length,
    nothing: own.every((c) => c.status === "info"),
  };
}

const LOCK_COUNT: Record<Lang, string[]> = {
  en: ["No locks", "One lock", "Two locks", "Three locks", "Four locks", "All five locks"],
  bn: ["কোনো তালা", "একটা তালা", "দুইটা তালা", "তিনটা তালা", "চারটা তালা", "পাঁচটা তালাই"],
};

/** The answer to "Is your website safe?". It never says more than a look from the outside can show. */
export function answer(checks: Found[], lang: Lang): [string, string] {
  const states = LOCKS.map((lock) => lockOf(checks, lock.group).state);
  const count = (state: LockState) => states.filter((s) => s === state).length;
  const [open, loose] = [count("open"), count("loose")];
  const n = LOCK_COUNT[lang][open || loose];
  if (open) return lang === "bn" ? ["এখনো না।", `${n} খোলা।`] : ["Not yet.", `${n} ${open === 1 ? "is" : "are"} open.`];
  if (loose) return lang === "bn" ? ["প্রায়।", `${n} পুরো লাগেনি।`] : ["Almost.", `${n} ${loose === 1 ? "isn’t" : "aren’t"} quite shut.`];
  return lang === "bn" ? ["বাইরে থেকে দেখে, হ্যাঁ।", "সব তালা ঠিকমতো বন্ধ।"] : ["From the outside, yes.", "Every lock holds."];
}

// ───────────────────────────────────────────── the report

/** What to fix first: what visitors would feel today, then what a stranger could misuse, then the finer settings. */
export const FIX_ORDER = [
  "https", "certificate", "tls", "forms", "mixed", "redirect", "dmarc", "spf", "cookies", "hsts", "frames", "versions",
  "nosniff", "csp", "thirdparty", "caa", "referrer", "permissions", "securitytxt", "dns",
];

/** Everything that needs work, open locks first, each in the order above. */
export function fixesOf<T extends Found>(checks: T[]): T[] {
  const rank = (c: Found) => (c.status === "fail" ? 0 : 100) + (FIX_ORDER.indexOf(c.id) + 1 || 99);
  return checks.filter(needsWork).sort((a, b) => rank(a) - rank(b));
}

const EXACT_LINES = [
  /Strict-Transport-Security: max-age=\d+; includeSubDomains/,
  /X-Content-Type-Options: nosniff/,
  /Referrer-Policy: strict-origin-when-cross-origin/,
  /Permissions-Policy: camera=\(\), microphone=\(\), geolocation=\(\)/,
  /Content-Security-Policy: frame-ancestors 'self'/,
  /0 issue "letsencrypt\.org"/,
  /v=DMARC1; p=quarantine; rua=mailto:[^\s।]+/,
  /Secure; SameSite=Lax/,
];

/** The part of a "how to fix" sentence that is typed letter for letter, so it can be copied: [before, line, after]. */
export function exactLine(fix: string): [string, string, string] | null {
  for (const pattern of EXACT_LINES) {
    const line = fix.match(pattern);
    if (line) return [fix.slice(0, line.index), line[0], fix.slice(line.index! + line[0].length)];
  }
  return null;
}

/** A report nobody asked for, so that the page can show one: three real findings of the scanner, on a made-up shop. */
export const SAMPLE_HOST = "yourshop.com";
export const SAMPLE_CHECKS: Check[] = [
  {
    id: "forms", group: "content", status: "fail",
    title: "A form sends what people type over insecure http://",
    detail: "Anything typed into it, like names, phone numbers or passwords, can be read on the way. It sends to {target}",
    fix: "Make the form send to an https:// address.",
    vars: { target: `http://${SAMPLE_HOST}/order` },
  },
  {
    id: "certificate", group: "connection", status: "warn",
    title: "The certificate expires in {days} days",
    detail: "When it expires, browsers block the site with a security warning.",
    fix: "Renew it now, and turn on automatic renewal.",
    vars: { days: 6 },
  },
  {
    id: "dmarc", group: "email", status: "warn",
    title: "No DMARC record for {domain}",
    detail: "Without DMARC, fake emails in your name (phishing) usually still get delivered.",
    fix: "Add a TXT record at _dmarc.{domain}: v=DMARC1; p=quarantine; rua=mailto:you@{domain}",
    vars: { domain: SAMPLE_HOST },
  },
];

// ───────────────────────────────────────────── the shop front

export const EXAMPLES = ["futels.com", "google.com", "github.com"];

export const FRONT = {
  question: { en: "Is your website safe?", bn: "আপনার ওয়েবসাইট কি নিরাপদ?" },
  intro: {
    en: "A night guard tugs at every lock on the street. We do that for your website: from the outside only, in about ten seconds, free.",
    bn: "রাতের পাহারাদার যেমন প্রতিটা দোকানের তালা টেনে দেখেন, আমরা তেমনি আপনার ওয়েবসাইটের তালাগুলো বাইরে থেকে টেনে দেখি। দশ সেকেন্ডের মতো লাগে, কোনো টাকা লাগে না।",
  },
  address: { en: "Website address", bn: "ওয়েবসাইটের ঠিকানা" },
  check: { en: "Check my website", bn: "আমার ওয়েবসাইট চেক করুন" },
  checking: { en: "Checking…", bn: "চেক হচ্ছে…" },
  wait: { en: "Checking {host}. It takes about ten seconds.", bn: "{host} চেক হচ্ছে। দশ সেকেন্ডের মতো লাগবে।" },
  tick: { en: "Tick the box above and the check starts by itself.", bn: "ওপরের ঘরে টিক দিন, চেক নিজে থেকেই শুরু হবে।" },
  offline: { en: "The check didn’t get through. Look at your internet connection and try again.", bn: "চেকটা পাঠানো যায়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।" },
  examples: { en: "For example:", bn: "যেমন:" },
  recent: { en: "Checked before:", bn: "আগে চেক করেছেন:" },
  toFix: { en: "{n} to fix", bn: "{n}টা ঠিক করতে হবে" },
  nothing: { en: "Nothing to check", bn: "দেখার কিছু নেই" },
  grade: { en: "Grade {grade}", bn: "গ্রেড {grade}" },
  score: { en: "{host} scores {score} out of 100.", bn: "{host} ১০০-তে {score} পেয়েছে।" },
  when: { en: "Checked {when}", bn: "চেক করা হয়েছে {when}" },
  refused: {
    en: "The site showed our check an error page ({status}), so parts of this report may be about that page.",
    bn: "সাইটটা আমাদের চেককে একটা এরর পেজ ({status}) দেখিয়েছে, তাই রিপোর্টের কিছু অংশ ওই পেজ নিয়ে হতে পারে।",
  },
  seeFixes: { en: "See what to fix", bn: "কী ঠিক করতে হবে দেখুন" },
  seeReport: { en: "See the report", bn: "রিপোর্ট দেখুন" },
} satisfies Record<string, Text>;

export const REPORT = {
  sampleTitle: { en: "You get a list, worst first", bn: "একটা তালিকা পাবেন, সবচেয়ে জরুরিটা আগে" },
  sampleText: {
    en: "Each problem comes with what can go wrong, how to fix it and, where there is one, the exact line to copy.",
    bn: "প্রতিটা সমস্যার সাথে লেখা থাকে এতে কী ক্ষতি হতে পারে, কীভাবে ঠিক করবেন, আর কোনো লাইন বসাতে হলে সেটাও।",
  },
  sample: { en: "Sample report for {host}", bn: "নমুনা রিপোর্ট: {host}" },
  title: { en: "Fix these, starting at the top", bn: "ওপর থেকে একটা একটা করে ঠিক করুন" },
  text: { en: "Want us to do it? Send us the address. We tell you the cost before we start.", bn: "আমরা ঠিক করে দেবো? ঠিকানাটা পাঠান। কাজ শুরুর আগেই খরচ জানিয়ে দেবো।" },
  ask: { en: "Ask us to fix these", bn: "আমাদের ঠিক করতে বলুন" },
  cleanTitle: { en: "Nothing to fix from the outside", bn: "বাইরে থেকে ঠিক করার কিছু নেই" },
  cleanText: {
    en: "Check again after you change something on the site. A new plugin or a missed renewal can open a lock without anyone noticing.",
    bn: "সাইটে কিছু বদলালে আবার চেক করুন। নতুন প্লাগইন বসালে বা সার্টিফিকেট নবায়ন করতে ভুলে গেলে তালা কখন খুলে যায়, টেরই পাওয়া যায় না।",
  },
  cleanAsk: { en: "Have it checked for you", bn: "নিয়মিত চেক করিয়ে নিন" },
  how: { en: "How to fix:", bn: "যেভাবে ঠিক করবেন:" },
  copyLine: { en: "Copy the line", bn: "লাইনটা কপি করুন" },
  copied: { en: "Copied", bn: "কপি হয়েছে" },
  holds: { en: "What holds", bn: "যা ঠিক আছে" },
  notes: { en: "Good to know", bn: "জেনে রাখুন" },
  copy: { en: "Copy report", bn: "রিপোর্ট কপি করুন" },
  share: { en: "Share link", bn: "লিংক শেয়ার করুন" },
  honest: {
    en: "This is a look from the outside. It doesn’t try passwords, test your forms or look inside your server, so it isn’t a full security audit.",
    bn: "এটা শুধু বাইরে থেকে দেখা। পাসওয়ার্ড দিয়ে ঢোকার চেষ্টা করে না, ফর্ম পরীক্ষা করে না, সার্ভারের ভেতরেও দেখে না। তাই এটা পুরো নিরাপত্তা অডিট নয়।",
  },
} satisfies Record<string, Text>;

/** A Bangla ending stays on the line of its word: "futels.com-এর" and "১০০-তে" never break after the hyphen. */
export const joined = (text: string) => text.replace(/([\w\u09e6-\u09ef)/])-(?=[\u0980-\u09ff])/g, "$1-\u2060");

/** "{host} scores {score}" with the words filled in. */
export const fill = (text: string, words: Record<string, string>) => text.replace(/\{(\w+)\}/g, (all, key: string) => words[key] ?? all);

// ───────────────────────────────────────────── below the check

export const SERVICE: Text[] = [
  { en: "Fix everything this check finds: HTTPS, browser settings, cookies and email records", bn: "এই চেকে যা ধরা পড়ে সব ঠিক করি: HTTPS, ব্রাউজারের সেটিং, কুকি আর ইমেইল রেকর্ড" },
  { en: "Look for the common holes in sign-in, forms and admin pages (the OWASP Top 10)", bn: "লগইন, ফর্ম আর অ্যাডমিন পেজে সাধারণ ফাঁকগুলো খুঁজি (OWASP Top 10)" },
  { en: "Update old plugins, themes and packages that have known holes", bn: "পুরোনো প্লাগইন, থিম আর প্যাকেজ, যেগুলোর ফাঁক সবার জানা, সেগুলো আপডেট করি" },
  { en: "Turn on two-step login and backups for your team’s email and accounts", bn: "আপনার টিমের ইমেইল আর অ্যাকাউন্টে দুই ধাপের লগইন আর ব্যাকআপ চালু করি" },
  { en: "Write a short report in plain words: what we found, what we fixed, what’s left", bn: "সহজ ভাষায় ছোট একটা রিপোর্ট দিই: কী পেয়েছি, কী ঠিক করেছি, কী বাকি" },
];

export const FAQ: { q: Text; a: Text }[] = [
  {
    q: { en: "Is it safe to check a website?", bn: "ওয়েবসাইট চেক করা কি নিরাপদ?" },
    a: {
      en: "Yes. The check only reads what any browser sees when it opens the site. It doesn’t log in, fill in forms or try any attack, so it can’t harm the site.",
      bn: "হ্যাঁ। যেকোনো ব্রাউজার সাইট খুললে যা দেখে, চেকটা শুধু সেটুকুই পড়ে। লগ ইন করে না, ফর্ম পূরণ করে না, কোনো হামলাও চালায় না, তাই সাইটের কোনো ক্ষতি হয় না।",
    },
  },
  {
    q: { en: "Do you keep the results?", bn: "আপনারা কি ফলাফল রেখে দেন?" },
    a: {
      en: "No. We don’t save which sites you check. A result is kept for five minutes only, so checking the same site again is quick. Your recent checks are remembered in your own browser.",
      bn: "না। আপনি কোন সাইট চেক করলেন, আমরা তা রাখি না। একটা ফলাফল শুধু পাঁচ মিনিট থাকে, যাতে একই সাইট আবার চেক করলে তাড়াতাড়ি হয়। আগে কী কী চেক করেছেন, তা শুধু আপনার নিজের ব্রাউজারে মনে রাখা থাকে।",
    },
  },
  {
    q: { en: "My site got a low grade. Is it hacked?", bn: "আমার সাইটের গ্রেড কম এসেছে। তাহলে কি হ্যাক হয়েছে?" },
    a: {
      en: "Not necessarily. The grade shows how well the site is protected, not whether it has been attacked. Most problems take minutes to fix.",
      bn: "গ্রেড কম মানেই হ্যাক নয়। গ্রেড দেখায় সাইটটা কতটা সুরক্ষিত, হামলা হয়েছে কি না তা নয়। বেশিরভাগ সমস্যা কয়েক মিনিটেই ঠিক করা যায়।",
    },
  },
  {
    q: { en: "What does a full security check cost?", bn: "পুরো নিরাপত্তা পরীক্ষার খরচ কত?" },
    a: {
      en: "It depends on the site. Send us the address and what it does, and we’ll tell you the cost before we start.",
      bn: "সাইটের ওপর নির্ভর করে। ঠিকানা আর সাইটটা কী কাজ করে জানান, কাজ শুরুর আগেই খরচ জানিয়ে দেবো।",
    },
  },
];
