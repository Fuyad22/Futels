// Futels Store: the apps and software Futels gives away or sells (page: /store, English: /en/store).
//
// To add an app, add one entry to STORE_APPS. Nothing else needs to change.
//  - priceBdt 0 = free. Any other number = a paid app, sold as a SUBSCRIPTION: priceBdt is the price per month in
//    Taka (shown as ৳499 / month). Add yearlyBdt too if there is a yearly price (shown as "or ৳4,990 / year").
//  - Only list what really exists. No ratings, review counts or download counts: show real data or nothing.
//  - An Android file (APK) or a Windows installer (.exe or .msi) goes in apk/ (served at /downloads, which needs a login);
//    link it in `get` with `download: true` (see shield.ts for the version, size and SHA-256 of Futels Shield's files,
//    and keep them in step with the files). A desktop app uses platforms: ["windows"], and `facts` names the Windows version.
import { SHIELD_APK } from "./shield";

export type Bilingual = { en: string; bn: string };

/** Flip to true once online payment (SSLCOMMERZ checkout) is working. Until then a paid app's button is
 * "Subscribe" and sends us a request through the contact form, so nobody is shown a button that can't take money. */
export const PAYMENTS_LIVE = false;

export type StorePlatform = "android" | "windows" | "web";

export type StoreApp = {
  slug: string;
  name: string;
  platforms: StorePlatform[];
  /** 0 = free. Otherwise the price per month, in Taka (paid apps are subscriptions). */
  priceBdt: number;
  /** The price for a year, in Taka, if there is one. */
  yearlyBdt?: number;
  /** A paid app people can start using before they pay, e.g. "First month free": shown on the card, and the button opens the app. */
  trial?: Bilingual;
  /** Still being built and tested: shown as "Early access". */
  early: boolean;
  icon: "shield" | "leaf" | "sparkle" | "cap" | "lock" | "cloud";
  tone: "ink" | "sage" | "brass" | "soft";
  tagline: Bilingual;
  /** Two or three short points. */
  points: Bilingual[];
  /** One small line: version, size, what it needs. */
  facts: Bilingual;
  /** The main button. `download` makes the browser save the file instead of opening it. */
  get: { label: Bilingual; href: string; download?: boolean };
  /** An optional second link. */
  more?: { label: Bilingual; href: string };
};

/** The Futels Climate widget app (apk/futels-climate.apk). Keep in step with the file and scripts/app-releases.json. */
export const CLIMATE_APK = { file: "/updates/futels-climate.apk", version: "0.1.2", size: "0.5 MB", sizeBn: "০.৫ MB" };

export const STORE_APPS: StoreApp[] = [
  {
    slug: "futels-shield",
    name: "Futels Shield",
    platforms: ["android"],
    priceBdt: 0,
    early: true,
    icon: "shield",
    tone: "ink",
    tagline: {
      en: "Tells you if a message or link is a scam, and stops calls from numbers you block.",
      bn: "কোন মেসেজ বা লিংক প্রতারণা, বলে দেয়। আপনার ব্লক করা নম্বরের কলও কেটে দেয়।",
    },
    points: [
      { en: "Check an SMS or link, in Bangla", bn: "এসএমএস বা লিংক বাংলায় যাচাই করুন" },
      { en: "Scam calls are hung up before they ring", bn: "প্রতারণার কল বাজার আগেই কেটে যায়" },
      { en: "Everything stays on your phone, no account", bn: "সব ফোনেই থাকে, অ্যাকাউন্ট লাগে না" },
    ],
    facts: {
      en: `Version ${SHIELD_APK.version} · ${SHIELD_APK.main.size} · Android 7 or newer`,
      bn: `সংস্করণ ${SHIELD_APK.version} · ${SHIELD_APK.main.size} · অ্যান্ড্রয়েড ৭ বা নতুন`,
    },
    get: { label: { en: "Download (APK)", bn: "নামান (APK)" }, href: SHIELD_APK.main.file, download: true },
    more: { label: { en: "Install steps and details", bn: "ইনস্টলের নিয়ম" }, href: "/futels-shield" },
  },
  {
    slug: "futels-agriculture",
    name: "Futels Agriculture",
    platforms: ["android", "web"],
    priceBdt: 0,
    early: true,
    icon: "leaf",
    tone: "sage",
    tagline: {
      en: "A Bangla app for farmers: local weather, a rice disease guide and a crop price notebook.",
      bn: "কৃষকের বাংলা অ্যাপ: এলাকার আবহাওয়া, ধানের রোগের গাইড আর ফসলের দামের খাতা।",
    },
    points: [
      { en: "Weather for your union and ward", bn: "ইউনিয়ন আর ওয়ার্ড ধরে আবহাওয়া" },
      { en: "A guide to common rice diseases", bn: "ধানের সাধারণ রোগের গাইড" },
      { en: "A notebook for crop prices", bn: "ফসলের দাম লিখে রাখার খাতা" },
    ],
    facts: { en: "ফসলবন্ধু · 57 MB · Android, or in your browser", bn: "ফসলবন্ধু · 57 MB · অ্যান্ড্রয়েডে, অথবা ব্রাউজারে" },
    get: { label: { en: "Download (APK)", bn: "নামান (APK)" }, href: "/downloads/fosholbondhu.apk", download: true },
    more: { label: { en: "Open the web version", bn: "ওয়েবে খুলুন" }, href: "/futels-agriculture/app" },
  },
  {
    slug: "futels-ai",
    name: "Futels AI",
    platforms: ["web"],
    priceBdt: 0,
    early: true,
    icon: "sparkle",
    tone: "brass",
    tagline: {
      en: "Chat, writing help, to-do lists and exam questions, in Bangla and English.",
      bn: "বাংলা ও ইংরেজিতে চ্যাট, লেখায় সাহায্য, কাজের তালিকা আর পরীক্ষার প্রশ্ন।",
    },
    points: [
      { en: "Chat in Bangla or English", bn: "বাংলা বা ইংরেজিতে চ্যাট" },
      { en: "Turn a long client chat into a to-do list", bn: "লম্বা ক্লায়েন্ট চ্যাট থেকে কাজের তালিকা" },
      { en: "Make exam questions", bn: "পরীক্ষার প্রশ্ন বানানো" },
    ],
    facts: { en: "Runs in your browser, nothing to install", bn: "ব্রাউজারেই চলে, কিছু ইনস্টল করতে হয় না" },
    get: { label: { en: "Open Futels AI", bn: "Futels AI খুলুন" }, href: "/futels-ai" },
  },
  {
    slug: "futels-climate",
    name: "Futels Climate",
    platforms: ["android", "web"],
    priceBdt: 0,
    early: true,
    icon: "cloud",
    tone: "soft",
    tagline: {
      en: "Your own union’s weather, air quality and warnings, right on your phone’s home screen.",
      bn: "আপনার নিজের ইউনিয়নের আবহাওয়া, বাতাসের মান আর সতর্কতা, সরাসরি ফোনের হোম স্ক্রিনে।",
    },
    points: [
      { en: "A home screen widget, in Bangla or English", bn: "হোম স্ক্রিনে উইজেট, বাংলা বা ইংরেজিতে" },
      { en: "Warnings for heat, cold nights, heavy rain and bad air", bn: "তীব্র গরম, ঠান্ডা রাত, ভারী বৃষ্টি আর খারাপ বাতাসের সতর্কতা" },
      { en: "Finds your union by your location, if you allow it, or choose it from the list. No account.", bn: "অনুমতি দিলে লোকেশন দেখে আপনার ইউনিয়ন চিনে নেয়, চাইলে তালিকা থেকে বেছে নিন। অ্যাকাউন্ট লাগে না" },
    ],
    facts: {
      en: `Version ${CLIMATE_APK.version} · ${CLIMATE_APK.size} · Android 7 or newer`,
      bn: `সংস্করণ ${CLIMATE_APK.version} · ${CLIMATE_APK.sizeBn} · অ্যান্ড্রয়েড ৭ বা নতুন`,
    },
    get: { label: { en: "Download (APK)", bn: "নামান (APK)" }, href: CLIMATE_APK.file, download: true },
    more: { label: { en: "Open the web version", bn: "ওয়েবে খুলুন" }, href: "/futels-climate" },
  },
  {
    slug: "futels-education",
    name: "Futels Education",
    platforms: ["android", "web"],
    // The same prices as the Education home page and the printed sales sheet (brand/sales).
    priceBdt: 1000,
    yearlyBdt: 10000,
    trial: { en: "First month free", bn: "প্রথম মাস ফ্রি" },
    early: false,
    icon: "cap",
    tone: "soft",
    tagline: {
      en: "Attendance, fees, receipts and results for schools and coaching centres.",
      bn: "স্কুল আর কোচিং সেন্টারের হাজিরা, বেতন, রসিদ আর পরীক্ষার ফল।",
    },
    points: [
      { en: "Take attendance in seconds", bn: "কয়েক সেকেন্ডে হাজিরা নিন" },
      { en: "Collect fees and print receipts", bn: "বেতন তুলুন, রসিদ প্রিন্ট করুন" },
      { en: "Guardians see reports in Bangla, no app needed", bn: "অভিভাবক বাংলায় রিপোর্ট দেখেন, অ্যাপ লাগে না" },
    ],
    facts: { en: "Version 0.1.0 · 45 MB · Android, or in your browser", bn: "সংস্করণ 0.1.0 · 45 MB · অ্যান্ড্রয়েডে, অথবা ব্রাউজারে" },
    get: { label: { en: "Download (APK)", bn: "নামান (APK)" }, href: "/updates/futels-education.apk", download: true },
    more: { label: { en: "Open the web version", bn: "ওয়েবে খুলুন" }, href: "/futels-education" },
  },
  {
    slug: "futels-security",
    name: "Futels Security check",
    platforms: ["web"],
    priceBdt: 0,
    early: false,
    icon: "lock",
    tone: "soft",
    tagline: {
      en: "Check how safe your website is, free, in about ten seconds.",
      bn: "আপনার ওয়েবসাইট কতটা নিরাপদ, প্রায় দশ সেকেন্ডে বিনামূল্যে দেখে নিন।",
    },
    points: [
      { en: "Connection, browser protection and cookies", bn: "কানেকশন, ব্রাউজার সুরক্ষা আর কুকি" },
      { en: "Email protection against fake senders", bn: "ভুয়া ইমেইল ঠেকানোর সুরক্ষা" },
      { en: "Every problem comes with how to fix it", bn: "প্রতিটা সমস্যার সঙ্গে ঠিক করার উপায়" },
    ],
    facts: { en: "Runs in your browser, no account", bn: "ব্রাউজারেই চলে, অ্যাকাউন্ট লাগে না" },
    get: { label: { en: "Check my website", bn: "আমার ওয়েবসাইট চেক করুন" }, href: "/futels-security" },
  },
];

export const isFree = (app: StoreApp) => app.priceBdt === 0;

/** "৳499" (Bangla digits on the Bangla page). */
export function taka(amount: number, bn: boolean): string {
  return `৳${amount.toLocaleString(bn ? "bn-BD" : "en-BD")}`;
}

/** "৳499 / month" (and "or ৳4,990 / year" when there is a yearly price). */
export function priceLabel(app: StoreApp, bn: boolean): { main: string; yearly?: string } {
  const main = `${taka(app.priceBdt, bn)} ${bn ? "/ মাস" : "/ month"}`;
  const yearly = app.yearlyBdt ? `${bn ? "অথবা" : "or"} ${taka(app.yearlyBdt, bn)} ${bn ? "/ বছর" : "/ year"}` : undefined;
  return { main, yearly };
}

/** What a card's main button does. A paid app's button is "Subscribe" (a request to us) until payments are live,
 * unless it starts with a free trial: then the button opens the app, because nothing is charged yet. */
export function getAction(app: StoreApp): { label: Bilingual; href: string; download?: boolean } {
  if (isFree(app) || app.trial || PAYMENTS_LIVE) return app.get;
  return { label: { en: "Subscribe", bn: "সাবস্ক্রাইব করুন" }, href: "/contact?topic=product" };
}
