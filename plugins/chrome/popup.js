// Futels Shield for Chrome: the toolbar window. Checks the open page's address and anything pasted, offline, with
// the same checker as the Shield Android app (engine.js). The weather comes from futels.com's public Futels Climate
// data (the same as the website's dashboard), kept for 30 minutes.
import { analyze, ADVICE } from "./engine.js";
import { DISTRICTS, CONDITIONS, conditionOf } from "./data.js";

const WORDS = {
  bn: {
    thisPage: "এই পাতার ঠিকানা", pasteLabel: "সন্দেহজনক মেসেজ বা লিংক এখানে দিন", pastePh: "যেমন: আপনার বিকাশ অ্যাকাউন্ট বন্ধ হবে, এখনই ভেরিফাই করুন bkash-verify.xyz",
    check: "যাচাই করুন", weather: "আবহাওয়া", offline: "যাচাই আপনার কম্পিউটারেই হয়, কিছু পাঠানো হয় না।", more: "আরও জানুন",
    verdicts: { dangerous: "বিপজ্জনক", suspicious: "সন্দেহজনক", safe: "সমস্যা দেখা যায়নি" },
    empty: "আগে কিছু লিখুন বা পেস্ট করুন।", todo: "যা করবেন", today: "আজ", loading: "আনা হচ্ছে…", failed: "আবহাওয়া এখন আনা গেলো না।",
    warns: { heat: "খুব গরম দিন আসছে", cold: "ঠান্ডা রাত আসছে", rain: "ভারী বৃষ্টির সম্ভাবনা", wind: "জোরালো বাতাসের সম্ভাবনা" },
    note: "এটা সাহায্যকারী যাচাই, নিশ্চয়তা নয়।",
  },
  en: {
    thisPage: "This page's address", pasteLabel: "Paste a suspicious message or link", pastePh: "e.g. Your bKash account will be closed, verify now at bkash-verify.xyz",
    check: "Check", weather: "Weather", offline: "Checked on your computer; nothing is sent.", more: "Learn more",
    verdicts: { dangerous: "Dangerous", suspicious: "Suspicious", safe: "No warning signs" },
    empty: "Type or paste something first.", todo: "What to do", today: "Today", loading: "Loading…", failed: "The weather couldn't be loaded just now.",
    warns: { heat: "Very hot day coming", cold: "Cold night coming", rain: "Heavy rain likely", wind: "Strong wind likely" },
    note: "A helper, not a guarantee.",
  },
};

const $ = (id) => document.getElementById(id);
let lang = "bn";
let lastText = "";

const BN = "০১২৩৪৫৬৭৮৯";
const num = (n) => (lang === "bn" ? String(n).replace(/\d/g, (d) => BN[d]) : String(n));
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  for (const child of children) node.append(child);
  return node;
};
/** "24°", with the ° in the system font (Tiro Bangla's ° looks like ০). */
const deg = (n) => {
  const span = el("span");
  span.append(n === null || n === undefined ? "–" : num(Math.round(n)), el("span", { className: "d", textContent: "°" }));
  return span;
};

function verdictBox(text) {
  const w = WORDS[lang];
  const result = analyze(text);
  const box = el("div", { className: `verdict ${result.verdict}` });
  box.append(el("h2", { textContent: `${w.verdicts[result.verdict]} · ${num(result.score)}/${num(100)}` }));
  const reasons = result.findings.filter((f) => f.points > 0 || result.verdict === "safe").slice(0, 5);
  if (reasons.length) {
    const ul = el("ul");
    for (const f of reasons) ul.append(el("li", {}, el("b", { textContent: f.title[lang] }), f.detail[lang]));
    box.append(ul);
  }
  const advice = el("div", { className: "advice" }, el("b", { textContent: w.todo }));
  const ul = el("ul");
  for (const line of ADVICE[result.verdict][lang]) ul.append(el("li", { textContent: line }));
  advice.append(ul, el("small", { textContent: w.note }));
  box.append(advice);
  return box;
}

function runCheck() {
  const text = $("text").value.trim();
  lastText = text;
  $("result").replaceChildren(text ? verdictBox(text) : el("p", { className: "muted", textContent: WORDS[lang].empty }));
}

async function checkPage() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.url || !/^https?:/.test(tab.url)) return;
    $("page").hidden = false;
    $("page-result").replaceChildren(verdictBox(new URL(tab.url).origin + new URL(tab.url).pathname));
  } catch {
    /* no tab (opened from the right-click menu) */
  }
}

// ---------- weather ----------

async function climate() {
  const { wx } = await chrome.storage.local.get("wx");
  if (wx && Date.now() - wx.at < 30 * 60_000) return wx.data;
  const response = await fetch("https://www.futels.com/api/climate");
  if (!response.ok) throw new Error(String(response.status));
  const data = await response.json();
  await chrome.storage.local.set({ wx: { at: Date.now(), data } });
  return data;
}

async function showWeather() {
  const w = WORDS[lang];
  const body = $("weather-body");
  body.replaceChildren(el("p", { className: "muted", textContent: w.loading }));
  try {
    const data = await climate();
    const d = data.districts.find((x) => x.key === $("district").value);
    if (!d) throw new Error("missing");
    const today = new Date(Date.now() + 6 * 3600_000).toISOString().slice(0, 10);
    const days = d.days.filter((x) => x.date >= today);
    const c = conditionOf(d.now.symbol);
    const todayBox = el("div", { className: "today" });
    if (days[0]) todayBox.append(w.today, " ", deg(days[0].max), " / ", deg(days[0].min));
    const box = el("div", { className: "wx" }, el("div", {}, el("div", { className: "t" }, deg(d.now.temp)), el("div", { className: "c", textContent: CONDITIONS[lang][c] })), todayBox);
    const warnings = [];
    for (const day of days.slice(0, 3)) {
      if (day.max !== null && day.max >= 36) warnings.push("heat");
      if (day.min !== null && day.min <= 10) warnings.push("cold");
      if (day.rain >= 50) warnings.push("rain");
      if (day.wind >= 40) warnings.push("wind");
    }
    body.replaceChildren(box, ...[...new Set(warnings)].map((k) => el("p", { className: "warn", textContent: w.warns[k] })));
  } catch {
    body.replaceChildren(el("p", { className: "muted", textContent: w.failed }));
  }
}

// ---------- language and start ----------

function applyLanguage() {
  document.documentElement.lang = lang;
  for (const node of document.querySelectorAll("[data-t]")) node.textContent = WORDS[lang][node.dataset.t];
  for (const node of document.querySelectorAll("[data-ph]")) node.placeholder = WORDS[lang][node.dataset.ph];
  for (const button of document.querySelectorAll(".lang button")) button.setAttribute("aria-pressed", String(button.dataset.lang === lang));
  const select = $("district");
  const chosen = select.value || "dhaka";
  select.replaceChildren(...[...DISTRICTS].sort((a, b) => a[lang].localeCompare(b[lang], lang)).map((d) => el("option", { value: d.key, textContent: d[lang] })));
  select.value = chosen;
}

async function start() {
  const saved = await chrome.storage.local.get(["lang", "district"]);
  lang = saved.lang === "en" ? "en" : "bn";
  applyLanguage();
  $("district").value = saved.district ?? "dhaka";
  for (const button of document.querySelectorAll(".lang button")) {
    button.addEventListener("click", () => {
      lang = button.dataset.lang;
      chrome.storage.local.set({ lang });
      applyLanguage();
      if (lastText) runCheck();
      checkPage();
      showWeather();
    });
  }
  $("check").addEventListener("click", runCheck);
  $("text").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) runCheck();
  });
  $("district").addEventListener("change", () => {
    chrome.storage.local.set({ district: $("district").value });
    showWeather();
  });

  if (new URLSearchParams(location.search).get("from") === "menu") {
    const { pending } = await chrome.storage.session.get("pending");
    if (pending?.text) {
      $("text").value = pending.text;
      runCheck();
    }
    chrome.action.setBadgeText({ text: "" });
  } else {
    checkPage();
  }
  showWeather();
}

start();
