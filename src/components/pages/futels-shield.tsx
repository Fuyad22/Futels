import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { SHIELD_APK } from "@/lib/shield";
import type { Lang } from "@/lib/i18n";
import { href } from "@/lib/i18n";
import "@/app/marketing.css";

/** Futels Shield: what the Android app does and where to get it, in English (/futels-shield) or Bangla (/bn/futels-shield). */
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
    ? [
        "নিচের বোতাম চেপে ফাইলটা নামান।",
        "ফাইলটা খুলুন। ফোন জানতে চাইবে এই উৎস থেকে অ্যাপ ইনস্টলের অনুমতি দেবেন কি না। “অনুমতি দিন” বেছে ইনস্টল করুন।",
        "অ্যাপ খুলে কল সুরক্ষা চালু করতে “কল সুরক্ষা” ট্যাবে গিয়ে “চালু করুন” চাপুন।",
      ]
    : [
        "Tap the button below to download the file.",
        "Open it. Your phone will ask whether to allow installing apps from this source. Allow it, then install.",
        "Open the app. To turn on call protection, go to the Call protection tab and tap Turn on.",
      ];

  return (
    <div className="futels-marketing" lang={lang} data-product="shield">
      <SiteNav lang={lang} />
      <main id="top" className="band band-light legal-sec">
        <div className="wrap">
          <header className="work-head">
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
          </header>

          <div className="work-grid">
            {cards.map(([title, text]) => (
              <article key={title} className="work-card">
                <h2 className="work-name">{title}</h2>
                <p className="work-summary">{text}</p>
              </article>
            ))}
          </div>

          <section className="work-cta" aria-labelledby="shield-get">
            <h2 id="shield-get">{bn ? "অ্যাপ নামান" : "Get the app"}</h2>
            <ol className="work-highlights">
              {steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <p>
              {bn
                ? `সংস্করণ ${SHIELD_APK.version} · ${SHIELD_APK.main.size} · অ্যান্ড্রয়েড ৭ বা তার নতুন (কল সুরক্ষার জন্য অ্যান্ড্রয়েড ১০ বা নতুন)`
                : `Version ${SHIELD_APK.version} · ${SHIELD_APK.main.size} · Android 7 or newer (call protection needs Android 10 or newer)`}
            </p>
            <a className="pill pill-dark pill-lg" href={SHIELD_APK.main.file} download>
              {bn ? "Futels Shield নামান (APK)" : "Download Futels Shield (APK)"}
            </a>
            <p className="sec-permission">
              {bn
                ? "এটা প্লে স্টোরের বাইরের সরাসরি ফাইল, তাই ফোন ইনস্টলের আগে সতর্ক করতে পারে। ফাইলটা ঠিক আছে কি না মিলিয়ে দেখতে চাইলে এর SHA-256:"
                : "This is a direct file, not from the Play Store, so your phone may warn you before installing. To check the file is the real one, its SHA-256 is:"}
            </p>
            <p className="mono sec-permission" style={{ overflowWrap: "anywhere" }}>{SHIELD_APK.main.sha256}</p>
            <p className="sec-permission">
              {bn ? "ইনস্টল করার সময় “এই অ্যাপ আপনার ফোনের সাথে মিলছে না” দেখালে (খুব পুরোনো ফোন), এই ফাইলটা নামান: " : "If the install says the app isn’t compatible (a very old phone), get this file instead: "}
              <a href={SHIELD_APK.older.file} download>{bn ? `পুরোনো ফোনের সংস্করণ (${SHIELD_APK.older.size})` : `Version for older phones (${SHIELD_APK.older.size})`}</a>
              <br />
              <span className="mono" style={{ overflowWrap: "anywhere" }}>SHA-256: {SHIELD_APK.older.sha256}</span>
            </p>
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
      <SiteFooter lang={lang} />
    </div>
  );
}
