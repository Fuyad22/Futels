// Futels Store: the apps and software Futels gives away or sells (page: /store, English: /en/store).
//
// To add an app, add one entry to STORE_APPS. Nothing else needs to change: it stands on the shelf with its own icon until it
// has a picture of its own (brand/store-shelf makes those; then set `photo`). Four apps fill a shelf on a computer, two on a phone.
//  - priceBdt 0 = free. Any other number = a paid app, sold as a SUBSCRIPTION: priceBdt is the price per month in
//    Taka (shown as ৳499 / month). Add yearlyBdt too if there is a yearly price (shown as "or ৳4,990 / year").
//  - Only list what really exists. No ratings, review counts or download counts: show real data or nothing.
//  - An Android file (APK) or a Windows installer (.exe or .msi) goes in apk/ (served at /downloads, which needs a login);
//    link it in `get` with `download: true` and give its size in `mb` (see shield.ts for the version, size and SHA-256 of
//    Futels Shield's files, and keep them in step with the files). A desktop app uses platforms: ["windows"].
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
  /** A paid app people can start using before they pay, e.g. "First month free": shown with the app, and the button opens the app. */
  trial?: Bilingual;
  /** Still being built and tested: shown as "Early access". */
  early: boolean;
  /** One sentence: what it does for you. */
  tagline: Bilingual;
  /** How big the download is, in megabytes (a million bytes). The box on the shelf is as big as this; an app without it stands there as a card. */
  mb?: number;
  /** One small line: what it runs on, or what you need for it. */
  needs: Bilingual;
  /** Anything else worth knowing before you get it. */
  note?: Bilingual;
  /** The page that tells more about it. */
  page: string;
  /** There is a picture of it on the shelf: public/media/store/<slug without "futels-">-<width>.webp. */
  photo: boolean;
  /** The main button. `download` makes the browser save the file instead of opening it. */
  get: { label: Bilingual; href: string; download?: boolean };
  /** An optional second link. */
  more?: { label: Bilingual; href: string };
};

/** The Futels Climate widget app (apk/futels-climate.apk). Keep in step with the file and scripts/app-releases.json. */
export const CLIMATE_APK = { file: "/updates/futels-climate.apk", version: "0.1.2", size: "0.5 MB", sizeBn: "০.৫ MB" };

const DOWNLOAD: Bilingual = { en: "Download (APK)", bn: "নামান (APK)" };
const IN_BROWSER: Bilingual = { en: "Open in the browser", bn: "ব্রাউজারে খুলুন" };
const ANDROID_7: Bilingual = { en: "Android 7+", bn: "অ্যান্ড্রয়েড ৭+" };
const NO_ACCOUNT: Bilingual = { en: "No account needed", bn: "অ্যাকাউন্ট লাগে না" };

export const STORE_APPS: StoreApp[] = [
  {
    slug: "futels-shield",
    name: "Futels Shield",
    platforms: ["android"],
    priceBdt: 0,
    early: true,
    tagline: {
      en: "Tells you if a message or link is a scam, and stops calls from numbers you block.",
      bn: "কোন মেসেজ বা লিংক প্রতারণা, বলে দেয়। আপনার ব্লক করা নম্বরের কলও কেটে দেয়।",
    },
    mb: parseFloat(SHIELD_APK.main.size),
    needs: ANDROID_7,
    page: "/futels-shield",
    photo: true,
    get: { label: DOWNLOAD, href: SHIELD_APK.main.file, download: true },
    more: { label: { en: "What it can do", bn: "কী কী করতে পারে" }, href: "/futels-shield" },
  },
  {
    slug: "futels-agriculture",
    name: "Futels Agriculture",
    platforms: ["android", "web"],
    priceBdt: 0,
    early: true,
    tagline: {
      en: "For farmers: local weather, a rice disease guide and a notebook for crop prices.",
      bn: "কৃষকের জন্য: এলাকার আবহাওয়া, ধানের রোগের গাইড আর ফসলের দাম লেখার খাতা।",
    },
    mb: 60,
    needs: ANDROID_7,
    note: { en: "Called ফসলবন্ধু on your phone", bn: "ফোনে নাম দেখাবে ফসলবন্ধু" },
    page: "/futels-agriculture",
    photo: true,
    get: { label: DOWNLOAD, href: "/downloads/fosholbondhu.apk", download: true },
    more: { label: IN_BROWSER, href: "/futels-agriculture/app" },
  },
  {
    slug: "futels-climate",
    name: "Futels Climate",
    platforms: ["android", "web"],
    priceBdt: 0,
    early: true,
    tagline: {
      en: "Your own union’s weather, air quality and warnings, right on your phone’s home screen.",
      bn: "আপনার নিজের ইউনিয়নের আবহাওয়া, বাতাসের মান আর সতর্কতা, ফোনের হোম স্ক্রিনেই।",
    },
    mb: parseFloat(CLIMATE_APK.size),
    needs: ANDROID_7,
    page: "/futels-climate",
    photo: true,
    get: { label: DOWNLOAD, href: CLIMATE_APK.file, download: true },
    more: { label: IN_BROWSER, href: "/futels-climate" },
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
    tagline: {
      en: "Attendance, fees, receipts and results for schools and coaching centres.",
      bn: "স্কুল আর কোচিং সেন্টারের হাজিরা, বেতন, রসিদ আর পরীক্ষার ফল।",
    },
    mb: 47,
    needs: ANDROID_7,
    page: "/futels-education",
    photo: true,
    get: { label: DOWNLOAD, href: "/updates/futels-education.apk", download: true },
    more: { label: IN_BROWSER, href: "/futels-education" },
  },
  {
    slug: "futels-ai",
    name: "Futels AI",
    platforms: ["web"],
    priceBdt: 0,
    early: true,
    tagline: {
      en: "Chat, writing help, to-do lists and exam questions, in Bangla and English.",
      bn: "বাংলা ও ইংরেজিতে চ্যাট, লেখায় সাহায্য, কাজের তালিকা আর পরীক্ষার প্রশ্ন।",
    },
    needs: { en: "Needs a free Futels account", bn: "ফ্রি Futels অ্যাকাউন্ট লাগে" },
    page: "/futels-ai",
    photo: true,
    get: { label: { en: "Open Futels AI", bn: "Futels AI খুলুন" }, href: "/futels-ai" },
  },
  {
    slug: "futels-security",
    name: "Futels Security check",
    platforms: ["web"],
    priceBdt: 0,
    early: false,
    tagline: {
      en: "See how safe your website is, in about ten seconds, and how to fix what is wrong.",
      bn: "আপনার ওয়েবসাইট কতটা নিরাপদ, প্রায় দশ সেকেন্ডে দেখে নিন। সমস্যা পেলে ঠিক করার উপায়ও বলে দেয়।",
    },
    needs: NO_ACCOUNT,
    page: "/futels-security",
    photo: true,
    get: { label: { en: "Check my website", bn: "ওয়েবসাইট চেক করুন" }, href: "/futels-security" },
  },
  {
    slug: "futels-library",
    name: "Futels Library",
    platforms: ["web"],
    priceBdt: 0,
    early: true,
    tagline: {
      en: "Find any book and read the free ones right there: Bangla classics, research and theses.",
      bn: "যেকোনো বই খুঁজুন, ফ্রি বই ওখানেই পড়ুন: বাংলা ক্লাসিক, গবেষণা আর থিসিস।",
    },
    needs: NO_ACCOUNT,
    page: "/futels-library",
    photo: true,
    get: { label: { en: "Open the library", bn: "লাইব্রেরি খুলুন" }, href: "/futels-library" },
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

/** "16.4 MB" (Bangla digits on the Bangla page). */
export const sizeLabel = (mb: number, bn: boolean) => `${mb.toLocaleString(bn ? "bn-BD" : "en-BD")} MB`;

/** What an app's main button does. A paid app's button is "Subscribe" (a request to us) until payments are live,
 * unless it starts with a free trial: then the button opens the app, because nothing is charged yet. */
export function getAction(app: StoreApp): { label: Bilingual; href: string; download?: boolean } {
  if (isFree(app) || app.trial || PAYMENTS_LIVE) return app.get;
  return { label: { en: "Subscribe", bn: "সাবস্ক্রাইব করুন" }, href: "/contact?topic=product" };
}
