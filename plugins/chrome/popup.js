// Futels Shield for Chrome: the toolbar window. Checks the open page's address and anything pasted, offline, with
// the same checker as the Shield Android app (engine.js). Below that, the weather of a union or a district from Futels
// Climate, which stays up to date while the window is open. The person picks the place from a list, or lets it follow
// this computer's location: that is off until they turn it on here, because Chrome itself doesn't ask in this window.
// climate/ is the website's own code (scripts/build-plugins.mjs).
import { analyze, ADVICE } from "./engine.js";
import { CONDITIONS, PLACE_WORDS, conditionOf } from "./data.js";
import { DISTRICTS } from "./climate/districts.js";
import { keepFresh } from "./climate/live.js";
import { myPlace } from "./climate/locate.js";
import { nowAt } from "./climate/now.js";
import { loadList, placesIn, searchList } from "./climate/place-list.js";
import { districtPlace, placeLine, upazilaName } from "./climate/place-names.js";

const SITE = "https://www.futels.com";

const WORDS = {
  bn: {
    thisPage: "এই পাতার ঠিকানা", pasteLabel: "সন্দেহজনক মেসেজ বা লিংক এখানে দিন", pastePh: "যেমন: আপনার বিকাশ অ্যাকাউন্ট বন্ধ হবে, এখনই ভেরিফাই করুন bkash-verify.xyz",
    check: "যাচাই করুন", weather: "আবহাওয়া", offline: "যাচাই আপনার কম্পিউটারেই হয়, যা যাচাই করেন তা কোথাও যায় না।", more: "আরও জানুন",
    verdicts: { dangerous: "বিপজ্জনক", suspicious: "সন্দেহজনক", safe: "সমস্যা দেখা যায়নি" },
    empty: "আগে কিছু লিখুন বা পেস্ট করুন।", todo: "যা করবেন", today: "আজ", tonight: "আজ রাতে", loading: "আনা হচ্ছে…", failed: "আবহাওয়া এখন আনা গেলো না।",
    warns: { heat: "খুব গরম দিন আসছে", cold: "ঠান্ডা রাত আসছে", rain: "ভারী বৃষ্টির সম্ভাবনা", wind: "জোরালো বাতাসের সম্ভাবনা" },
    note: "এটা সাহায্যকারী যাচাই, নিশ্চয়তা নয়।",
    locateNote: "চালু করলে আপনি যেখানে থাকবেন, সেখানকার আবহাওয়া নিজে থেকেই দেখাবে। আপনার ইউনিয়ন খুঁজতে লোকেশনটা futels.com-এ যায়, তবে রেখে দেওয়া হয় না।",
    denied: "এই কম্পিউটারে লোকেশন বন্ধ করা আছে। কম্পিউটারের সেটিংসে চালু করুন, বা তালিকা থেকে বেছে নিন।",
    stop: "তালিকা থেকে কোনো জায়গা বেছে নিলে লোকেশন আর দেখা হবে না।",
  },
  en: {
    thisPage: "This page's address", pasteLabel: "Paste a suspicious message or link", pastePh: "e.g. Your bKash account will be closed, verify now at bkash-verify.xyz",
    check: "Check", weather: "Weather", offline: "Checked on your computer; what you check is never sent.", more: "Learn more",
    verdicts: { dangerous: "Dangerous", suspicious: "Suspicious", safe: "No warning signs" },
    empty: "Type or paste something first.", todo: "What to do", today: "Today", tonight: "Tonight", loading: "Loading…", failed: "The weather couldn't be loaded just now.",
    warns: { heat: "Very hot day coming", cold: "Cold night coming", rain: "Heavy rain likely", wind: "Strong wind likely" },
    note: "A helper, not a guarantee.",
    locateNote: "Turn this on and you get the weather wherever you are, by itself. To find your union, your location is sent to futels.com, which doesn't keep it.",
    denied: "Location is turned off on this computer. Turn it on in the computer's settings, or choose from the list.",
    stop: "Choose a place from the list to stop using your location.",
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

const FRESH = 10 * 60_000;
let place = districtPlace(DISTRICTS.find((d) => d.key === "dhaka")); // shown now
let chosen = false; // picked by hand or found, not just where everyone starts
let follow = false; // the person turned on "use my location"
let weather = null; // { id, data }: the last forecast and the place it is for
let failed = false;
let drawn = "";
let stopWeather = () => {};

/** Fetches the place's forecast now and every 10 minutes, for as long as the window is open. */
function keepWeather() {
  stopWeather();
  failed = false;
  const { id } = place;
  stopWeather = keepFresh(async (signal) => {
    try {
      const response = await fetch(`${SITE}/api/climate/place/${id}`, { signal });
      if (!response.ok) throw new Error(String(response.status));
      weather = { id, data: await response.json() };
      failed = false;
      chrome.storage.local.set({ wx: weather });
      drawWeather();
    } catch (error) {
      if (id === place.id && !signal.aborted) {
        failed = true;
        drawWeather();
      }
      throw error; // so that it tries again soon
    }
  }, FRESH);
  drawWeather();
}

/** The weather at this minute. Without internet the hours of the last forecast still tell it, for up to a day. */
function drawWeather() {
  const w = WORDS[lang];
  const at = Date.now();
  const data = weather?.id === place.id ? weather.data : null;
  const now = data && nowAt(data, at);
  const today = new Date(at + 6 * 3600_000).toISOString().slice(0, 10);
  const days = now ? data.days.filter((x) => x.date >= today) : [];
  // Drawn again only when something changed, so that a screen reader doesn't read it out every minute.
  const key = JSON.stringify([lang, place.id, now, days.slice(0, 3), failed]);
  if (key === drawn) return;
  drawn = key;
  if (!now) {
    $("weather-body").replaceChildren(el("p", { className: "muted", textContent: failed ? w.failed : w.loading }));
    return;
  }
  const todayBox = el("div", { className: "today" });
  // From 2 pm the forecast has no high for today any more, only the coming night's low.
  if (days[0]?.max === null) todayBox.append(w.tonight, " ", deg(days[0].min));
  else if (days[0]) todayBox.append(w.today, " ", deg(days[0].max), " / ", deg(days[0].min));
  const box = el("div", { className: "wx" }, el("div", {}, el("div", { className: "t" }, deg(now.temp)), el("div", { className: "c", textContent: CONDITIONS[lang][conditionOf(now.symbol)] })), todayBox);
  const warnings = [];
  for (const day of days.slice(0, 3)) {
    if (day.max !== null && day.max >= 36) warnings.push("heat");
    if (day.min !== null && day.min <= 10) warnings.push("cold");
    if (day.rain >= 50) warnings.push("rain");
    if (day.wind >= 40) warnings.push("wind");
  }
  $("weather-body").replaceChildren(box, ...[...new Set(warnings)].map((k) => el("p", { className: "warn", textContent: w.warns[k] })));
}

// ---------- the place ----------

let list = null; // every union, fetched when the list is first opened
let listFailed = false;
let district = null; // the district open in the list
let locating = "idle"; // idle, finding, denied, notFound, outside, rough
let search = 0; // a newer search, or a place picked by hand, makes the older search's answer not count

function drawPlace() {
  const w = WORDS[lang], p = PLACE_WORDS[lang];
  const open = !$("places").hidden;
  $("place-name").textContent = place[lang];
  $("place").title = p.change;
  $("place").setAttribute("aria-expanded", String(open));
  $("here").toggleAttribute("hidden", !place.auto);
  $("place-where").textContent = placeLine(place, lang);
  $("place-where").hidden = !place.upazila;
  // "Use my location" is offered until there is a place, and after that inside the list.
  $("locate-box").hidden = chosen && !open && locating === "idle";
  $("locate").disabled = locating === "finding";
  $("locate-text").textContent = locating === "finding" ? p.finding : follow ? p.following : p.locate;
  const problem = { denied: w.denied, notFound: p.notFound, outside: p.outside, rough: p.rough }[locating];
  $("locate-note").textContent = problem ?? (follow ? w.stop : w.locateNote);
  $("locate-note").classList.toggle("problem", Boolean(problem));
}

function setPlace(next) {
  const moved = next.id !== place.id;
  place = next;
  chosen = true;
  chrome.storage.local.set({ place, follow });
  drawPlace();
  if (moved) keepWeather();
}

function pick(next) {
  search++;
  follow = false;
  locating = "idle";
  $("places").hidden = true;
  setPlace(next);
  drawPlace();
  $("place").focus();
}

/** Where this computer is. `tapped`: they asked just now, so a problem is worth telling. */
async function findMe(tapped) {
  const mine = ++search;
  if (tapped) {
    locating = "finding";
    drawPlace();
  }
  let state = "idle";
  try {
    const found = await myPlace(place, tapped, SITE);
    if (mine !== search) return;
    if (found) {
      follow = true;
      if (found.rough) state = "rough";
      setPlace(found.place);
    } else state = "outside";
  } catch (error) {
    if (mine !== search) return;
    state = error.why ?? "notFound";
  }
  // By itself it only follows quietly: the place from last time stays when this one can't be told.
  locating = tapped ? state : "idle";
  if (tapped && state === "idle") $("places").hidden = true;
  if (tapped && state !== "idle") openPlaces(state === "rough" ? place.district : null);
  drawPlace();
}

function openPlaces(at) {
  district = at;
  $("search").value = "";
  $("places").hidden = false;
  drawList();
  if (list) return;
  listFailed = false;
  loadList(SITE)
    .then((all) => (list = all), () => (listFailed = true))
    .then(drawList);
}

function drawList() {
  const w = PLACE_WORDS[lang];
  const show = (key) => {
    district = key;
    $("search").value = "";
    drawList();
    $("list").scrollTop = 0;
  };
  const option = (text, small, onClick) => {
    const button = el("button", { type: "button", onclick: onClick }, el("span", { textContent: text }));
    if (small) button.append(el("small", { textContent: small }));
    return el("li", {}, button);
  };
  const note = (text) => el("p", { className: "muted", textContent: text });
  const waiting = list ? [] : [note(listFailed ? w.listFailed : WORDS[lang].loading)];
  const found = searchList($("search").value, list, district);
  const at = DISTRICTS.find((d) => d.key === district);
  if (found) {
    $("list").replaceChildren(
      el("ul", {}, ...found.districts.map((d) => option(d[lang], w.districtNote, () => show(d.key))), ...found.places.map((p) => option(p[lang], placeLine(p, lang), () => pick(p)))),
      ...waiting,
      ...(found.more ? [note(w.more)] : list && !found.districts.length && !found.places.length ? [note(w.none)] : []),
    );
  } else if (at) {
    $("list").replaceChildren(
      el("button", { type: "button", className: "back", textContent: `‹ ${w.allDistricts}`, onclick: () => show(null) }),
      el("ul", {}, option(w.town.replace("{name}", at[lang]), w.townNote, () => pick(districtPlace(at)))),
      ...waiting,
      ...(list ? placesIn(list, at.key) : []).flatMap(({ upazila, places }) => [
        el("h3", { textContent: upazilaName(upazila, lang) }),
        el("ul", { className: "grid" }, ...places.map((p) => option(p[lang], p.kind === "paurashava" ? (lang === "bn" ? "পৌরসভা" : "Paurashava") : "", () => pick(p)))),
      ]),
    );
  } else {
    const districts = [...DISTRICTS].sort((a, b) => a[lang].localeCompare(b[lang], lang));
    $("list").replaceChildren(el("ul", { className: "grid" }, ...districts.map((d) => option(d[lang], "", () => show(d.key)))));
  }
}

// ---------- language and start ----------

function applyLanguage() {
  document.documentElement.lang = lang;
  for (const node of document.querySelectorAll("[data-t]")) node.textContent = WORDS[lang][node.dataset.t];
  for (const node of document.querySelectorAll("[data-ph]")) node.placeholder = WORDS[lang][node.dataset.ph];
  for (const button of document.querySelectorAll(".lang button")) button.setAttribute("aria-pressed", String(button.dataset.lang === lang));
  $("search").placeholder = PLACE_WORDS[lang].search;
  $("search").setAttribute("aria-label", PLACE_WORDS[lang].search);
  drawPlace();
  if (!$("places").hidden) drawList();
}

async function start() {
  const saved = await chrome.storage.local.get(["lang", "place", "follow", "wx", "district"]);
  lang = saved.lang === "en" ? "en" : "bn";
  follow = saved.follow === true;
  const before = DISTRICTS.find((d) => d.key === saved.district); // chosen in version 0.1, which only had districts
  if (saved.place?.id) place = saved.place;
  else if (before) place = districtPlace(before);
  chosen = Boolean(saved.place?.id || before);
  if (saved.wx?.id) weather = saved.wx;
  applyLanguage();
  for (const button of document.querySelectorAll(".lang button")) {
    button.addEventListener("click", () => {
      lang = button.dataset.lang;
      chrome.storage.local.set({ lang });
      applyLanguage();
      if (lastText) runCheck();
      checkPage();
      drawWeather();
    });
  }
  $("check").addEventListener("click", runCheck);
  $("text").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) runCheck();
  });
  $("place").addEventListener("click", () => {
    if ($("places").hidden) {
      openPlaces(chosen ? place.district : null);
      $("search").focus();
    } else $("places").hidden = true;
    locating = locating === "finding" ? locating : "idle";
    drawPlace();
  });
  $("locate").addEventListener("click", () => findMe(true));
  $("search").addEventListener("input", drawList);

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
  keepWeather();
  setInterval(drawWeather, 30_000);
  if (follow) findMe(false);
}

start();
