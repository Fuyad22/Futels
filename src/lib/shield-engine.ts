// Futels Shield's scam checker, in TypeScript: the same rules as the Android app
// (futels-shield/lib/engine/shield_engine.dart). Keep the two in step: a rule changed in one should change in the other.
//
// Reads a message or a link and says how risky it looks. No network and no imports, so the same file runs on the
// server (the API and the AI connector) and inside the Chrome extension (bundled by scripts/build-plugins.mjs).
// It looks for the habits scam messages share in Bangladesh: fake bKash/Nagad/bank pages, "send your PIN or OTP",
// fake prizes and "wrong transfer" stories, hidden (shortened) links, scary deadlines. 60+ is "dangerous",
// 25-59 "suspicious", below that "safe". A helper, not a guarantee.

export type Verdict = "safe" | "suspicious" | "dangerous";

export type Finding = {
  id: string;
  /** How much this adds to the risk score (0 for good news). */
  points: number;
  title: { bn: string; en: string };
  detail: { bn: string; en: string };
  /** The link this finding is about, when it is about one. */
  url?: string;
};

export type Analysis = { verdict: Verdict; score: number; findings: Finding[]; urls: string[] };

type Brand = { bn: string; en: string; keywords: string[]; official: string[] };

const BRANDS: Brand[] = [
  { bn: "বিকাশ", en: "bKash", keywords: ["bkash"], official: ["bkash.com"] },
  { bn: "নগদ", en: "Nagad", keywords: ["nagad"], official: ["nagad.com.bd"] },
  { bn: "উপায়", en: "Upay", keywords: ["upaybd"], official: ["upaybd.com"] },
  { bn: "ডাচ্-বাংলা ব্যাংক", en: "Dutch-Bangla Bank", keywords: ["dutchbangla", "dbblbank"], official: ["dutchbanglabank.com", "dbbl.com.bd"] },
  { bn: "ব্র্যাক ব্যাংক", en: "BRAC Bank", keywords: ["bracbank"], official: ["bracbank.com"] },
  { bn: "সিটি ব্যাংক", en: "City Bank", keywords: ["citybank"], official: ["thecitybank.com"] },
  { bn: "ইসলামী ব্যাংক", en: "Islami Bank", keywords: ["islamibank"], official: ["islamibankbd.com"] },
  { bn: "সোনালী ব্যাংক", en: "Sonali Bank", keywords: ["sonalibank"], official: ["sonalibank.com.bd"] },
  { bn: "বাংলাদেশ ব্যাংক", en: "Bangladesh Bank", keywords: ["bangladeshbank"], official: ["bb.org.bd"] },
  { bn: "গ্রামীণফোন", en: "Grameenphone", keywords: ["grameenphone"], official: ["grameenphone.com"] },
  { bn: "বাংলালিংক", en: "Banglalink", keywords: ["banglalink"], official: ["banglalink.net"] },
  { bn: "টেলিটক", en: "Teletalk", keywords: ["teletalk"], official: ["teletalk.com.bd"] },
  { bn: "পাঠাও", en: "Pathao", keywords: ["pathao"], official: ["pathao.com"] },
  { bn: "দারাজ", en: "Daraz", keywords: ["daraz"], official: ["daraz.com.bd", "daraz.com"] },
  { bn: "ফেসবুক", en: "Facebook", keywords: ["facebook"], official: ["facebook.com", "fb.com", "fb.me", "messenger.com"] },
  { bn: "হোয়াটসঅ্যাপ", en: "WhatsApp", keywords: ["whatsapp"], official: ["whatsapp.com", "whatsapp.net", "wa.me"] },
];

const TWO_LEVEL = new Set(["com.bd", "gov.bd", "edu.bd", "org.bd", "net.bd", "ac.bd", "mil.bd", "info.bd", "co.uk", "com.au", "co.in", "com.pk"]);
const SHORTENERS = new Set([
  "bit.ly", "tinyurl.com", "t.co", "goo.gl", "is.gd", "cutt.ly", "rb.gy", "shorturl.at", "tiny.cc", "ow.ly",
  "buff.ly", "rebrand.ly", "t.ly", "s.id", "v.gd", "bl.ink", "shorturl.asia", "tinyurl.is", "qr.ae",
]);
const RISKY_ENDINGS = new Set([
  "xyz", "top", "click", "live", "icu", "cfd", "sbs", "buzz", "rest", "monster", "work", "loan", "gq", "tk", "ml",
  "ga", "cf", "zip", "mov", "bid", "vip", "win", "cyou", "quest", "lol",
]);
const FREE_HOSTS = [
  "wixsite.com", "weebly.com", "blogspot.com", "000webhostapp.com", "github.io", "netlify.app", "vercel.app",
  "web.app", "firebaseapp.com", "glitch.me", "pages.dev", "workers.dev", "sites.google.com", "carrd.co",
];

const URL_PATTERN =
  /((?:https?:\/\/|www\.)[^\s<>"]+)|(\b(?:[a-z0-9-]+\.)+(?:com|net|org|info|xyz|top|click|live|icu|cfd|sbs|buzz|online|site|link|shop|store|club|vip|win|app|apk|bd|co|me|ly|gl|io|in|tk|ml|ga|cf|gq|work|loan|bid|cc|us|uk)(?:\/[^\s<>"]*)?)/gi;

export function extractUrls(text: string): string[] {
  const found: string[] = [];
  for (const match of text.matchAll(URL_PATTERN)) {
    const url = match[0].replace(/[.,;:!?)\]}"'।]+$/u, "");
    if (!url || found.includes(url)) continue;
    // an email address is not a web link
    const start = match.index ?? 0;
    if (start > 0 && text[start - 1] === "@") continue;
    found.push(url);
  }
  return found;
}

function registrable(host: string): string {
  const labels = host.split(".");
  if (labels.length <= 2) return host;
  const last2 = labels.slice(-2).join(".");
  if (TWO_LEVEL.has(last2) && labels.length >= 3) return labels.slice(-3).join(".");
  return last2;
}

const isOfficial = (host: string, brand: Brand) => brand.official.some((d) => host === d || host.endsWith(`.${d}`));

function lookalikeForm(host: string): string {
  const swaps: Record<string, string> = { "0": "o", "1": "l", "3": "e", "5": "s", "@": "a", $: "s" };
  let out = "";
  for (const char of host.toLowerCase()) {
    if (char === "." || char === "-" || char === "_") continue;
    out += swaps[char] ?? char;
  }
  return out;
}

function distance(a: string, b: string): number {
  if (a === b) return 0;
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const current = [i, ...new Array<number>(b.length).fill(0)];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost);
    }
    previous = current;
  }
  return previous[b.length];
}

const f = (id: string, points: number, bnTitle: string, enTitle: string, bnDetail: string, enDetail: string, url?: string): Finding => ({
  id,
  points,
  title: { bn: bnTitle, en: enTitle },
  detail: { bn: bnDetail, en: enDetail },
  ...(url ? { url } : {}),
});

function parseHost(raw: string): { host: string; userInfo: boolean; path: string } | null {
  try {
    const url = new URL(raw.includes("://") ? raw : `https://${raw}`);
    if (!url.hostname) return null;
    return { host: url.hostname.toLowerCase().replace(/^\[|\]$/g, ""), userInfo: Boolean(url.username || url.password), path: url.pathname.toLowerCase() + url.search.toLowerCase() };
  } catch {
    return null;
  }
}

/** Checks one link on its own. */
export function checkUrl(raw: string): Finding[] {
  const findings: Finding[] = [];
  const parsed = parseHost(raw);
  if (!parsed) return findings;
  const { host, path } = parsed;
  const explicitHttp = raw.toLowerCase().startsWith("http://");
  const reg = registrable(host);

  let officialBrand: Brand | null = null;
  for (const brand of BRANDS) if (isOfficial(host, brand)) officialBrand = brand;
  const govBd = host === "gov.bd" || host.endsWith(".gov.bd");

  if (parsed.userInfo) {
    findings.push(f("at-sign", 40, "ঠিকানার ভেতরে লুকানো আরেকটা ঠিকানা", "Another address hidden inside the link",
      "লিংকে “@” চিহ্ন দিয়ে আসল গন্তব্য লুকানো থাকে। দেখতে এক সাইট মনে হলেও আপনাকে অন্য জায়গায় নিয়ে যায়।",
      "An “@” in a link hides where it really goes. It looks like one site but takes you to another.", raw));
  }
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    findings.push(f("ip-host", 40, "নামের বদলে নম্বর দেওয়া ঠিকানা", "A number instead of a name",
      "আসল প্রতিষ্ঠান নিজেদের নামের ঠিকানা ব্যবহার করে। শুধু নম্বর (আইপি) দেওয়া লিংক সাধারণত প্রতারণার।",
      "Real companies use their own name in their address. A link that is just numbers (an IP address) is usually a scam.", raw));
  }
  if (host.includes("xn--")) {
    findings.push(f("punycode", 40, "অক্ষর নকল করা ঠিকানা", "Look-alike letters in the address",
      "ঠিকানায় এমন অক্ষর আছে যা দেখতে পরিচিত অক্ষরের মতো, কিন্তু আসলে আলাদা। এটা ভুয়া সাইটের পুরোনো কৌশল।",
      "The address uses letters that look like familiar ones but are different. An old fake-site trick.", raw));
  }
  if (SHORTENERS.has(reg)) {
    findings.push(f("shortener", 25, "ছোট করা লিংক, আসল ঠিকানা দেখা যায় না", "Shortened link hides the real address",
      "bit.ly-র মতো লিংকে ক্লিক না করলে বোঝা যায় না কোথায় যাবে। অচেনা কারও পাঠানো হলে খুলবেন না।",
      "With links like bit.ly you can't see where they go until you open them. Don't open one from someone you don't know.", raw));
  }
  if (explicitHttp) {
    findings.push(f("no-https", 15, "নিরাপদ সংযোগ (https) নেই", "No secure connection (https)",
      "লিংকটা http দিয়ে শুরু, মানে আপনি যা লিখবেন তা পথে কেউ পড়ে ফেলতে পারে। পাসওয়ার্ড বা পিন এখানে দেবেন না।",
      "The link starts with http, so what you type can be read on the way. Never enter a password or PIN here.", raw));
  }
  if (/\.apk($|\?)/.test(path)) {
    findings.push(f("apk", 50, "অ্যাপ ইনস্টল করার ফাইল (APK)", "An app install file (APK)",
      "প্লে স্টোরের বাইরের APK ফোনে ঢুকে এসএমএস, ব্যাংকিং অ্যাপ আর পিন চুরি করতে পারে। অচেনা লিংক থেকে কখনো ইনস্টল করবেন না।",
      "An APK from outside the Play Store can steal your SMS, banking apps and PIN. Never install one from an unknown link.", raw));
  }
  const ending = host.split(".").pop() ?? "";
  if (RISKY_ENDINGS.has(ending) && !officialBrand) {
    findings.push(f("risky-ending", 20, `সন্দেহজনক ঠিকানা (.${ending})`, `Suspicious ending (.${ending})`,
      `এই ধরনের সস্তা ঠিকানা (.${ending}) প্রতারণার সাইটে অনেক দেখা যায়, যদিও সবগুলো খারাপ নয়।`,
      `Cheap endings like .${ending} are common on scam sites, though not all of them are bad.`, raw));
  }
  if (FREE_HOSTS.some((free) => host === free || host.endsWith(`.${free}`))) {
    findings.push(f("free-host", 15, "ফ্রি ওয়েবসাইট বানানোর জায়গায় তৈরি পাতা", "Page made on a free website builder",
      "কোনো ব্যাংক বা মোবাইল ব্যাংকিং সার্ভিস এমন ঠিকানায় আপনার তথ্য চায় না। যে কেউ এখানে ভুয়া পাতা বানাতে পারে।",
      "No bank or mobile banking service asks for your details on an address like this. Anyone can make a fake page here.", raw));
  }
  if (host.length > 40 || host.split(".").length >= 5) {
    findings.push(f("long-host", 15, "অস্বাভাবিক লম্বা ঠিকানা", "Unusually long address",
      "প্রতারকরা আসল নামের আগে-পরে অনেক শব্দ জুড়ে ঠিকানা লম্বা করে, যাতে এক নজরে ধরা না পড়ে।",
      "Scammers pad a real name with extra words so the fake doesn't stand out at a glance.", raw));
  }

  if (officialBrand) {
    findings.push(f("official", 0, `এটা ${officialBrand.bn}-এর আসল ঠিকানা`, `This is ${officialBrand.en}'s real address`,
      `${reg} এই প্রতিষ্ঠানের নিজের ওয়েবসাইট। তবে মেসেজটা আসলেই তাদের পাঠানো কি না, আলাদা করে যাচাই করুন।`,
      `${reg} is their own website. Still check separately that the message really came from them.`, raw));
  } else if (govBd) {
    findings.push(f("official-gov", 0, "সরকারি (.gov.bd) ঠিকানা", "A government (.gov.bd) address",
      ".gov.bd শুধু সরকারি প্রতিষ্ঠান পায়, তাই এটা সাধারণত নির্ভরযোগ্য।",
      "Only government offices can get .gov.bd, so it is usually trustworthy.", raw));
  } else {
    const squashed = lookalikeForm(host);
    const tokens = host.split(/[.\-_]/).map(lookalikeForm).filter((t) => t.length >= 5);
    outer: for (const brand of BRANDS) {
      for (const keyword of brand.keywords) {
        if (squashed.includes(keyword)) {
          findings.push(f("brand-in-host", 60, `ভুয়া ${brand.bn} ঠিকানা মনে হচ্ছে`, `Looks like a fake ${brand.en} address`,
            `ঠিকানায় “${brand.bn}” নামটা আছে, কিন্তু এটা ${brand.bn}-এর আসল ওয়েবসাইট নয় (আসল: ${brand.official[0]})। প্রতারকরা এভাবে নাম মিলিয়ে ভুয়া পাতা বানায়।`,
            `The address contains “${brand.en}” but isn't ${brand.en}'s real website (the real one is ${brand.official[0]}). Scammers borrow names like this.`, raw));
          break outer;
        }
        if (keyword.length >= 5 && tokens.some((t) => t !== keyword && distance(t, keyword) <= 1)) {
          findings.push(f("lookalike", 60, `ভুয়া ${brand.bn} ঠিকানা মনে হচ্ছে`, `Looks like a fake ${brand.en} address`,
            `ঠিকানাটা “${brand.bn}”-এর নামের সাথে প্রায় মিলে যায়, কিন্তু এক-দুটো অক্ষর আলাদা। আসল ঠিকানা: ${brand.official[0]}।`,
            `The address is almost “${brand.en}” but a letter or two is different. The real address is ${brand.official[0]}.`, raw));
          break outer;
        }
      }
    }
    if (!findings.some((x) => x.id === "brand-in-host" || x.id === "lookalike") && /(login|signin|verify|secure|update|bonus|gift|reward|claim|prize|offer)/.test(host)) {
      findings.push(f("bait-word", 10, "ঠিকানায় “লগইন/বোনাস/ভেরিফাই”-এর মতো টোপ শব্দ", "Bait words like “login/bonus/verify” in the address",
        "প্রতারকরা ঠিকানায় এসব শব্দ বসিয়ে বিশ্বাসযোগ্য করে তোলে।", "Scammers put words like these in addresses to look trustworthy.", raw));
    }
  }
  return findings;
}

const WARNING = /(শেয়ার করবেন না|কাউকে (?:বলবেন না|দেবেন না|দিবেন না|জানাবেন না)|do not share|never share|don.?t share|কারো সাথে শেয়ার)/i;
const SECRET_WORD = /(\botp\b|\bpin\b|পিন|ওটিপি|পাসওয়ার্ড|\bpassword\b|ভেরিফিকেশন কোড|verification code|সিকিউরিটি কোড|security code)/i;
const ASK_VERB = /(দিন|দেন|বলুন|বলেন|পাঠান|জানান|শেয়ার করুন|এন্টার|\bsend\b|\bshare\b|\bprovide\b|\bgive\b|\btell\b|\breply\b|\benter\b|\bconfirm\b)/i;

type TextRule = { id: string; points: number; title: [string, string]; detail: [string, string]; pattern: RegExp };

const TEXT_RULES: TextRule[] = [
  {
    id: "prize", points: 35, title: ["পুরস্কার বা লটারির টোপ", "Prize or lottery bait"],
    detail: ["বিনা কারণে “আপনি জিতেছেন” বলা প্রতারণার সবচেয়ে পুরোনো কৌশল। আপনি কোনো লটারিতে অংশ না নিয়ে থাকলে জেতার প্রশ্নই আসে না।",
      "“You have won” out of nowhere is the oldest scam trick. If you didn't enter a lottery, you can't have won it."],
    pattern: /(অভিনন্দন|বিজয়ী|পুরস্কার|লটারি|লাকি ড্র|জিতেছেন|congratulations|you have won|you.?ve won|\bwinner\b|lottery|\bprize\b|lucky draw)/i,
  },
  {
    id: "urgent", points: 20, title: ["তাড়াহুড়ো বা ভয় দেখানো", "Rushing you or scaring you"],
    detail: ["অ্যাকাউন্ট বন্ধ, ব্লক বা সময় শেষ হয়ে যাচ্ছে, এমন ভয় দেখিয়ে আপনাকে ভাবার সময় দেয় না। আসল প্রতিষ্ঠান এভাবে চাপ দেয় না।",
      "“Your account will be closed or blocked” leaves you no time to think. Real companies don't pressure you like this."],
    pattern: /(অ্যাকাউন্ট.{0,12}(বন্ধ|ব্লক|স্থগিত)|একাউন্ট.{0,12}(বন্ধ|ব্লক|স্থগিত)|সিম.{0,12}বন্ধ|২৪ ঘণ্টা|২৪ ঘন্টা|24 hours|suspended|blocked|deactivat|এখনই|এক্ষুনি|জরুরি|\burgent\b|immediately|within \d+ hours|locked)/i,
  },
  {
    id: "wrong-transfer", points: 40, title: ["“ভুল করে টাকা পাঠিয়েছি” গল্প", "The “I sent money by mistake” story"],
    detail: ["ভুল করে টাকা চলে গেছে, ফেরত দিন: এটা সাধারণ প্রতারণা। অনেক সময় আসলে কোনো টাকা আসেই না। নিজের অ্যাপে ব্যালেন্স দেখে নিন, আর অজানা কাউকে টাকা পাঠাবেন না।",
      "“Money went to you by mistake, please send it back” is a common scam. Often no money arrived at all. Check your balance in your own app and don't send money to strangers."],
    pattern: /((ভুল|ভুলে).{0,40}(টাকা|ক্যাশ).{0,60}(ফেরত|ফিরিয়ে|পাঠিয়ে দিন|পাঠান)|(টাকা|ক্যাশ).{0,40}(ভুল|ভুলে).{0,60}(ফেরত|ফিরিয়ে|পাঠিয়ে দিন|পাঠান)|sent .{0,30}by mistake|wrong number.{0,40}(send|return) (it )?back)/i,
  },
  {
    id: "earn", points: 25, title: ["ঘরে বসে আয় বা সহজ লোনের টোপ", "Easy money or easy loan bait"],
    detail: ["সহজ কাজে অনেক আয়, জামানত ছাড়া লোন বা দ্বিগুণ লাভের প্রতিশ্রুতি বিনিয়োগ প্রতারণার লক্ষণ। আগে টাকা দিতে বললে আরও সাবধান।",
      "Big pay for easy work, loans with no security or doubled profits are signs of an investment scam. Be extra careful if they want money first."],
    pattern: /(ঘরে বসে.{0,10}(আয়|ইনকাম)|দৈনিক.{0,10}(আয়|ইনকাম)|বিনা সুদে|জামানত ছাড়া|ইনভেস্ট|দ্বিগুণ|work from home|earn \$?\d|double your|guaranteed profit|easy loan|instant loan)/i,
  },
  {
    id: "official-pretend", points: 25, title: ["সিম বা পরিচয়পত্র বন্ধ হওয়ার ভয়", "Threat to block your SIM or ID"],
    detail: ["বিটিআরসি, এনআইডি বা মোবাইল কোম্পানির নামে “সিম বন্ধ হবে” বা “তথ্য আপডেট করুন” বলে তথ্য চাওয়া প্রতারণা। এসব তারা এসএমএসে লিংক দিয়ে চায় না।",
      "Asking for details in the name of BTRC, NID or a mobile company (“your SIM will be blocked”, “update your details”) is a scam. They don't ask by SMS link."],
    pattern: /((এনআইডি|জাতীয় পরিচয়পত্র|nid).{0,40}(আপডেট|যাচাই|বন্ধ|ব্লক)|বিটিআরসি|btrc|সিম.{0,20}(রেজিস্ট্রেশন|আপডেট))/i,
  },
  {
    id: "install-app", points: 30, title: ["অ্যাপ ইনস্টল করতে বলা", "Asked to install an app"],
    detail: ["কেউ আপনাকে অ্যাপ নামিয়ে ফোন নিয়ন্ত্রণ করতে দিতে বললে সাবধান। AnyDesk বা TeamViewer-এর মতো অ্যাপে প্রতারক আপনার ফোনের পুরো নিয়ন্ত্রণ নিতে পারে।",
      "Be careful if someone asks you to install an app. With apps like AnyDesk or TeamViewer a scammer can take over your phone."],
    pattern: /(অ্যাপ.{0,20}(ইনস্টল|ডাউনলোড)|ডাউনলোড করুন|anydesk|teamviewer|quicksupport|download the app|install the app|\bapk\b)/i,
  },
  {
    id: "chat-contact", points: 10, title: ["হোয়াটসঅ্যাপে যোগাযোগ করতে বলা", "Asked to talk on WhatsApp"],
    detail: ["আসল সেবা সাধারণত নিজেদের অফিসিয়াল নম্বর বা অ্যাপ থেকে যোগাযোগ করে, হোয়াটসঅ্যাপে নয়।",
      "Real services usually contact you from their official number or app, not on WhatsApp."],
    pattern: /(হোয়াটসঅ্যাপ|whatsapp|telegram|টেলিগ্রাম|\bimo\b|ইমো).{0,40}(যোগাযোগ|মেসেজ|contact|message|text)/i,
  },
];

export const verdictOf = (score: number): Verdict => (score >= 60 ? "dangerous" : score >= 25 ? "suspicious" : "safe");

/** Checks a whole message (or a single link). */
export function analyze(input: string): Analysis {
  const text = input.trim();
  if (!text) return { verdict: "safe", score: 0, findings: [], urls: [] };

  const findings: Finding[] = [];
  const urls = extractUrls(text);
  for (const url of urls) findings.push(...checkUrl(url));

  const lower = text.toLowerCase();
  if (!WARNING.test(lower) && SECRET_WORD.test(lower) && ASK_VERB.test(lower)) {
    findings.push(f("ask-secret", 45, "পিন, ওটিপি বা পাসওয়ার্ড চাওয়া হচ্ছে", "Asking for your PIN, OTP or password",
      "বিকাশ, নগদ, ব্যাংক বা কোনো সেবা কখনো ফোন বা মেসেজে আপনার পিন, ওটিপি বা পাসওয়ার্ড চায় না। যে চাইছে সে প্রতারক। এটা কাউকে দেবেন না, কোনো ফর্মেও লিখবেন না।",
      "bKash, Nagad, banks and other services never ask for your PIN, OTP or password by phone or message. Whoever is asking is a scammer. Don't give it to anyone or type it into any form."));
  }
  for (const rule of TEXT_RULES) {
    if (rule.pattern.test(lower)) findings.push(f(rule.id, rule.points, rule.title[0], rule.title[1], rule.detail[0], rule.detail[1]));
  }

  const score = Math.min(100, findings.reduce((sum, x) => sum + x.points, 0));
  // Worst first; good news last. (A stable sort, like the app's.)
  findings.sort((a, b) => b.points - a.points);
  return { verdict: verdictOf(score), score, findings, urls };
}

/** What to do next, for each verdict. */
export const ADVICE: Record<Verdict, { bn: string[]; en: string[] }> = {
  dangerous: {
    bn: ["লিংকে ক্লিক করবেন না, কোনো তথ্য দেবেন না।", "পিন বা ওটিপি কাউকে বলবেন না।", "ভুলে দিয়ে ফেললে এখনই বিকাশ ১৬২৪৭ বা নগদ ১৬১৬৭-এ ফোন করুন।", "মেসেজটা ডিলিট করুন, নম্বরটা ব্লক করুন।"],
    en: ["Don't open the link or give any details.", "Never tell anyone your PIN or OTP.", "If you already did, call bKash 16247 or Nagad 16167 right away.", "Delete the message and block the number."],
  },
  suspicious: {
    bn: ["তাড়াহুড়ো করবেন না, আগে যাচাই করুন।", "লিংকে না গিয়ে প্রতিষ্ঠানের অ্যাপ নিজে খুলে দেখুন।", "পিন বা ওটিপি কাউকে দেবেন না।"],
    en: ["Don't rush: check first.", "Open the company's own app yourself instead of the link.", "Never give your PIN or OTP to anyone."],
  },
  safe: {
    bn: ["কোনো সন্দেহজনক চিহ্ন পাওয়া যায়নি, তবু পিন বা ওটিপি কাউকে দেবেন না।"],
    en: ["No warning signs found, but still never give your PIN or OTP to anyone."],
  },
};
