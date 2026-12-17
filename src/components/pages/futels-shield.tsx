import { SiteFooter } from "@/components/site-footer";
import { GuideLink } from "@/components/guide-link";
import { ScrollFrames } from "@/components/scroll-frames";
import { SiteNav } from "@/components/site-nav";
import { SHIELD_APK } from "@/lib/shield";
import type { Lang } from "@/lib/i18n";
import { href } from "@/lib/i18n";
import "@/app/marketing.css";
import "@/app/marketing-futels-shield.css";

/** One line icon per feature card: message check, blocked call, phone check, on your phone only. */
const FEATURE_ICONS = [
  <><path d="M5 5h14a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 17h-7.5L7 20.5V17H5a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 5 5z" /><path d="m8.8 11 2.2 2.2 4.2-4.2" /></>,
  <><path d="M6.6 4.5h2.6l1.4 3.6-1.8 1.2a9.5 9.5 0 0 0 5.9 5.9l1.2-1.8 3.6 1.4v2.6a1.8 1.8 0 0 1-1.9 1.8A15.2 15.2 0 0 1 4.8 6.4a1.8 1.8 0 0 1 1.8-1.9z" /><path d="m15 4.5 4.5 4.5M19.5 4.5 15 9" /></>,
  <><rect x="6.5" y="3" width="11" height="18" rx="2.5" /><path d="M10.5 18h3M9.5 10.5l1.8 1.8 3.2-3.3" /></>,
  <><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5M12 14.5v2.5" /></>,
];

/** The glass shield scene (rendered in Blender): wide frames for computers, portrait crops for phones. */
const SHIELD_FRAMES = {
  desktop: { path: "/media/shield-scroll/d", count: 120, width: 1440, height: 900 },
  phone: { path: "/media/shield-scroll/p", count: 60, width: 800, height: 1000 },
};
const SHIELD_CUTOFFS = [0, 0.26, 0.76];

/** Futels Shield: what the Android app does and where to get it, in Bangla (/futels-shield) or English (/en/futels-shield). */
export function FutelsShieldPage({ lang }: { lang: Lang }) {
  const bn = lang === "bn";
  const to = (path: string) => href(lang, path);
  const cards = bn
    ? [
        ["মেসেজ আর লিংক চেক", "সন্দেহজনক এসএমএস বা লিংক পেস্ট করুন, বা যেকোনো অ্যাপ থেকে “শেয়ার” করুন। অ্যাপ বলে দেয় নিরাপদ, সন্দেহজনক নাকি বিপজ্জনক, আর কেন। ভুয়া বিকাশ/নগদ লিংক, পিন বা ওটিপি চাওয়া, “আপনি জিতেছেন” আর “ভুল করে টাকা পাঠিয়েছি”-র গল্প ধরা পড়ে।"],
        ["অচেনা কল আটকান", "যে নম্বর থেকে প্রতারণার ফোন আসে, তালিকায় রাখুন। ওই নম্বরের কল বাজার আগেই কেটে যাবে, বা নীরব হয়ে থাকবে। চাইলে একটা দেশের সব নম্বর একবারে আটকানো যায়।"],
        ["ফোন চেক করুন", "এক চাপে দেখে নিন স্ক্রিন লক আর নিরাপত্তা আপডেট ঠিক আছে কি না, কোন অ্যাপ আপনার এসএমএস, কন্টাক্ট বা লোকেশন দেখতে পারে, আর কোন অ্যাপ স্ক্রিন পড়ছে বা স্টোরের বাইরে থেকে এসেছে। প্রতিটা সমস্যার সাথে ঠিক করার বোতাম আছে।"],
        ["সব আপনার ফোনেই", "অ্যাপের ইন্টারনেট অনুমতিই নেই, তাই আপনার মেসেজ, লিংক বা নম্বর ফোনের বাইরে যেতে পারে না। অ্যাকাউন্ট লাগে না, বিজ্ঞাপন নেই।"],
      ]
    : [
        ["Check messages and links", "Paste a suspicious SMS or link, or share it from any app. The app says safe, suspicious or dangerous, and why. It catches fake bKash and Nagad links, requests for a PIN or OTP, “you have won” messages and “I sent money by mistake” stories."],
        ["Stop unwanted calls", "Add the numbers scammers call from. Calls from them are hung up before they ring, or silenced. You can also block every number from a country in one go."],
        ["Check your phone", "One tap checks the phone itself (screen lock, security updates), which apps can read your SMS, contacts or location, and risky apps that read your screen or came from outside a store. Each problem comes with a button to fix it."],
        ["All on your phone", "The app has no internet permission, so your messages, links and numbers cannot leave your phone. No account, no ads."],
      ];
  const steps = bn
    ? ["ফাইলটা নামান", "খুলে ইনস্টল করুন (ফোন অনুমতি চাইলে “অনুমতি দিন”)", "“কল সুরক্ষা” ট্যাবে গিয়ে “চালু করুন” চাপুন"]
    : ["Download the file", "Open it and install (allow it if your phone asks)", "Go to Call protection and tap Turn on"];

  return (
    <div className="futels-marketing" lang={lang}>
      <SiteNav lang={lang} />
      <main id="top" className="band band-light legal-sec">
        <div className="wrap">
          <header className="work-head app-hero">
            <div className="app-hero-text">
            <p className="eyebrow eyebrow-product">
              {/* eslint-disable-next-line @next/next/no-img-element -- a small static SVG */}
              <img src="/icons/products/futels-shield.svg" alt="" width={40} height={40} />
              Futels Shield
            </p>
            <h1 className="legal-title">{bn ? "প্রতারণা থেকে ফোন বাঁচান" : "Keep your phone safe from scams"}</h1>
            <p className="legal-intro">
              {bn
                ? "Futels Shield বাংলায় বলে দেয় কোন মেসেজ বা লিংক প্রতারণা হতে পারে, ব্লক করা নম্বরের কল বাজার আগেই আটকে দেয়, আর ফোনের সেটিং ও অ্যাপ ঠিক আছে কি না দেখে দেয়। অ্যান্ড্রয়েডের জন্য, বিনামূল্যে।"
                : "Futels Shield tells you, in Bangla, which messages and links may be scams, stops calls from numbers you block before they ring, and checks your phone's settings and apps. For Android, free."}
            </p>
            <p className="app-hero-actions">
              <a className="pill pill-dark pill-lg" href="#shield-get">{bn ? "অ্যাপ নামান" : "Get the app"}</a>
              <span className="app-hero-note">{bn ? "ফ্রি · অ্যান্ড্রয়েড" : "Free · Android"}</span>
            </p>
            <GuideLink slug="futels-shield" lang={lang} />
            </div>
            {/* A real screen from the app (emulator, Shield 0.4.0): a sample scam SMS checked as dangerous. */}
            <figure className="app-hero-phone">
              <div className="prod-phone app-phone">
                {/* eslint-disable-next-line @next/next/no-img-element -- a small static screenshot */}
                <img
                  src="/screens/futels-shield.webp"
                  alt={bn ? "Futels Shield একটা ভুয়া বিকাশ মেসেজকে বিপজ্জনক বলছে" : "Futels Shield marking a fake bKash message as dangerous"}
                  width={520}
                  height={903}
                  fetchPriority="high"
                />
              </div>
              <figcaption>{bn ? "আসল অ্যাপের স্ক্রিন, নমুনা মেসেজ দিয়ে" : "A real app screen, with a sample message"}</figcaption>
            </figure>
          </header>

          {/* Scroll scene: scams fly in from every side and break on the glass shield, then the tick lights up. */}
          <ScrollFrames
            id="shield-story"
            label={bn ? "Futels Shield কীভাবে রক্ষা করে, ছোট অ্যানিমেশনে" : "How Futels Shield protects you, as a short animation"}
            desktop={SHIELD_FRAMES.desktop}
            phone={SHIELD_FRAMES.phone}
            cutoffs={SHIELD_CUTOFFS}
            beats={
              bn
                ? [
                    { title: "প্রতারণা আসে চারদিক থেকে।", text: "ভুয়া বিকাশ-নগদ লিংক, পিন বা ওটিপি চাওয়া মেসেজ, অচেনা নম্বরের কল।" },
                    { title: "Shield চিনিয়ে দেয়, আটকে দেয়।", text: "মেসেজ বা লিংক দিলেই বলে দেয় নিরাপদ নাকি বিপজ্জনক। ব্লক করা নম্বরের কল বাজার আগেই কেটে যায়।" },
                    { title: "সব থাকে আপনার ফোনেই।", text: "অ্যাপের ইন্টারনেট অনুমতিই নেই। অ্যাকাউন্ট লাগে না, বিজ্ঞাপন নেই, টাকাও লাগে না।" },
                  ]
                : [
                    { title: "Scams come from every side.", text: "Fake bKash and Nagad links, messages asking for your PIN or OTP, calls from unknown numbers." },
                    { title: "Shield spots them and stops them.", text: "Give it a message or link and it tells you if it is safe or dangerous. Calls from numbers you block end before they ring." },
                    { title: "Everything stays on your phone.", text: "The app has no internet permission. No account, no ads, and it is free." },
                  ]
            }
            cta={{ label: bn ? "অ্যাপ নামান" : "Get the app", href: "#shield-get" }}
          />

          {/* Four features, two by two, each with its own icon (a row of three left the fourth alone). */}
          <div className="work-grid shield-features">
            {cards.map(([title, text], i) => (
              <article key={title} className="work-card">
                <span className="shield-feature-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                    {FEATURE_ICONS[i]}
                  </svg>
                </span>
                <h2 className="work-name">{title}</h2>
                <p className="work-summary">{text}</p>
              </article>
            ))}
          </div>

          <section className="work-cta dl-panel" aria-labelledby="shield-get">
            <h2 id="shield-get">{bn ? "অ্যাপ নামান" : "Get the app"}</h2>
            <ol className="dl-steps">
              {steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <div className="dl-action">
              <a className="pill pill-dark pill-lg" href={SHIELD_APK.main.file}>
                {bn ? "Futels Shield নামান (APK)" : "Download Futels Shield (APK)"}
              </a>
              <span className="dl-meta">
                {bn
                  ? `সংস্করণ ${SHIELD_APK.version} · ${SHIELD_APK.main.size} · অ্যান্ড্রয়েড ৭+ (কল সুরক্ষায় ১০+)`
                  : `Version ${SHIELD_APK.version} · ${SHIELD_APK.main.size} · Android 7+ (call protection: Android 10+)`}
              </span>
            </div>
            <details className="dl-more">
              <summary>{bn ? "ফাইল যাচাই আর পুরোনো ফোনের সংস্করণ" : "Verify the file, and a version for older phones"}</summary>
              <div className="dl-more-body">
                <p>
                  {bn
                    ? "এটা প্লে স্টোরের বাইরের সরাসরি ফাইল, তাই ফোন সতর্ক করতে পারে। নামানো ফাইলের SHA-256 নিচেরটার সাথে মিললে ফাইলটা ঠিক আছে।"
                    : "This file comes directly from us, not the Play Store, so your phone may warn you. If your downloaded file's SHA-256 matches the one below, it is the real file."}
                </p>
                <p className="dl-hash"><span>{bn ? "মূল সংস্করণ" : "Main version"}</span>{SHIELD_APK.main.sha256}</p>
                <p>
                  {bn ? "খুব পুরোনো ফোনে “মিলছে না” দেখালে: " : "If your phone says it isn’t compatible: "}
                  <a href={SHIELD_APK.older.file}>{bn ? `পুরোনো ফোনের সংস্করণ (${SHIELD_APK.older.size})` : `Version for older phones (${SHIELD_APK.older.size})`}</a>
                </p>
                <p className="dl-hash"><span>{bn ? "পুরোনো ফোনের সংস্করণ" : "Older-phone version"}</span>{SHIELD_APK.older.sha256}</p>
              </div>
            </details>
          </section>

          <section className="legal-body" aria-labelledby="shield-limits">
            <h2 id="shield-limits">{bn ? "যা জানা দরকার" : "Good to know"}</h2>
            <ul>
              <li>
                {bn
                  ? "Futels Shield একটা সহায়ক, নিশ্চয়তা নয়। সব প্রতারণা ধরতে পারে না, মাঝেমধ্যে ভুলও করে। নিশ্চিত না হলে প্রতিষ্ঠানের অফিসিয়াল অ্যাপ বা হেল্পলাইনে যাচাই করুন।"
                  : "Futels Shield is a helper, not a guarantee. It cannot catch every scam and can sometimes be wrong. If you are unsure, check with the company’s official app or helpline."}
              </li>
              <li>
                {bn
                  ? "এই সংস্করণে কল আটকাতে আপনার নিজের তালিকার নম্বরই লাগে। অচেনা সব নম্বর নিজে নিজে চেনা যায় না।"
                  : "In this version, call blocking uses the numbers on your own list. It cannot recognise unknown scam numbers by itself."}
              </li>
              <li>
                {bn ? "আমাদের গোপনীয়তা নীতি: " : "Our privacy policy: "}
                <a href={to("/futels-shield/privacy")}>{bn ? "Futels Shield-এর গোপনীয়তা নীতি" : "Futels Shield privacy policy"}</a>
              </li>
              <li>
                {bn ? "প্রশ্ন বা সমস্যা হলে লিখুন: " : "Questions or problems: "}
                <a href="mailto:support@futels.tech">support@futels.tech</a>
              </li>
            </ul>
          </section>
        </div>
      </main>
      <SiteFooter lang={lang} product="Shield" icon="futels-shield" />
    </div>
  );
}
