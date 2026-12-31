import { AgriStandaloneToApp } from "@/components/agri-standalone";
import { GuideLink } from "@/components/guide-link";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import type { Lang } from "@/lib/i18n";
import { later } from "@/lib/later";
import apps from "../../../public/downloads/apps.json";
import "@/app/marketing.css";
import "@/app/marketing-futels-agriculture.css";

/** The farmer app (Flutter web build in public/futels-agriculture/app) and its Android file (needs a Futels login, see src/app/downloads). */
const APP_HREF = "/futels-agriculture/app";
const APK_HREF = "/downloads/fosholbondhu.apk";
const APK = apps.apps["com.futels.krishi"];
const APK_MB = Math.round(APK.apks[0].size / 1024 / 1024);

const bnDigits = (s: string | number) => String(s).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);

const ARROW = <path d="M5 12h14M13 6l6 6-6 6" />;
const DOWNLOAD = <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />;
const Icon = ({ children }: { children: React.ReactNode }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

/** Phone frame around a real screenshot of the app (390 px wide phone, shot at 2x, saved 540 px wide). */
function Phone({ src, alt, className, eager }: { src: string; alt: string; className?: string; eager?: boolean }) {
  return (
    <div className={`agri-phone${className ? ` ${className}` : ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- small static screenshots, sized by CSS */}
      <img src={src} alt={alt} width={540} height={1169} loading={eager ? "eager" : "lazy"} decoding="async" />
    </div>
  );
}

/** One line icon per "good to know" card: lock, flask, phone, gift. */
const KNOW_ICONS = [
  <><rect x="4" y="10" width="16" height="10" rx="3" /><path d="M8 10V7.5a4 4 0 0 1 8 0V10" /></>,
  <><path d="M9 3h6M10 3v5.5L5 19a1.5 1.5 0 0 0 1.3 2h11.4a1.5 1.5 0 0 0 1.3-2L14 8.5V3" /><path d="M7.5 15h9" /></>,
  <><path d="M6.6 4.5h2.6l1.4 3.6-1.8 1.2a9.5 9.5 0 0 0 5.9 5.9l1.2-1.8 3.6 1.4v2.6a1.8 1.8 0 0 1-1.9 1.8A15.2 15.2 0 0 1 4.8 6.4a1.8 1.8 0 0 1 1.8-1.9z" /></>,
  <><path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13" /><path d="M12 7c-1.5-3-5-3.5-5-1.5S10 7 12 7zm0 0c1.5-3 5-3.5 5-1.5S14 7 12 7z" /></>,
];

/** Futels Agriculture: what the farmer app ফসলবন্ধু does and where to open or get it, in Bangla (/futels-agriculture) or English (/en/futels-agriculture). */
export function FutelsAgriculturePage({ lang }: { lang: Lang }) {
  const bn = lang === "bn";
  const features = bn
    ? [
        { shot: "weather", title: "আপনার এলাকার আবহাওয়া", text: "ইউনিয়ন বা ওয়ার্ড ধরে আজকের আর সামনের ৭ দিনের আবহাওয়া, সাথে খেতের কাজের পরামর্শ।" },
        { shot: "diseases", title: "ধানের রোগ চেনার গাইড", text: "কোন রোগে পাতা কেমন দেখায়, কত দ্রুত ছড়ায় আর কী করবেন, সহজ ভাষায়।" },
        { shot: "photo", title: "পাতার ছবি দেখে রোগ চেনা", text: "ছবি তুলুন, কয়েকটি সম্ভাব্য রোগ আর তাদের লক্ষণ দেখে মিলিয়ে নিন। ছবি আপনার ফোনেই থাকে, কোথাও পাঠানো হয় না।", tag: "পরীক্ষামূলক, ভুলও হতে পারে" },
        { shot: "prices", title: "আজকের বাজারদর", text: "কৃষি বিপণন অধিদপ্তরের আজকের দাম দেখুন, আর নিজের বিক্রির দাম খাতায় লিখে রাখুন।" },
      ]
    : [
        { shot: "weather", title: "Weather for your area", text: "Today and the next 7 days for your union or ward, with advice for work in the field." },
        { shot: "diseases", title: "A guide to rice diseases", text: "How each disease looks on the leaf, how fast it spreads and what to do, in plain words." },
        { shot: "photo", title: "Check a leaf from a photo", text: "Take a photo and see a few diseases it may be, with the signs to compare. The photo stays on your phone and is never sent anywhere.", tag: "Being tested, can be wrong" },
        { shot: "prices", title: "Today’s market prices", text: "Today’s prices from the Department of Agricultural Marketing, and a notebook for the prices you sell at." },
      ];
  const steps = bn
    ? [
        ["এলাকা বেছে নিন", "ফোনের লোকেশনের অনুমতি দিন, অথবা তালিকা থেকে ইউনিয়ন বেছে নিন।"],
        ["আবহাওয়া আর পরামর্শ দেখুন", "বৃষ্টি, ঝড় বা গরমের আগেই খেতের কাজ ঠিক করে নিন।"],
        ["দরকার হলে পাতার ছবি দিন", "পাতায় দাগ দেখলে ছবি তুলে সম্ভাব্য রোগগুলো আর করণীয় দেখুন।"],
      ]
    : [
        ["Choose your area", "Allow your phone’s location, or pick your union from the list."],
        ["See the weather and advice", "Plan work in the field before rain, storms or heat."],
        ["Send a leaf photo if you need to", "If you see spots on a leaf, take a photo and see the likely disease and what to do."],
      ];
  const know = bn
    ? [
        ["ছবি ফোনেই থাকে", "পাতার ছবি ফোনের ভেতরেই পরীক্ষা হয়, কোথাও পাঠানো হয় না।"],
        ["ছবি দেখে চেনা পরীক্ষামূলক", "অ্যাপ একটি রোগের নাম বলে না, কয়েকটি সম্ভাবনা দেখায়। শুধু এর ভিত্তিতে ওষুধ দেবেন না।"],
        ["নিশ্চিত হতে ১৬১২৩", "কৃষি কল সেন্টার ১৬১২৩ বা উপজেলা কৃষি অফিসে যোগাযোগ করুন।"],
        ["বিনামূল্যে", "অ্যাপ চালাতে কোনো টাকা বা অ্যাকাউন্ট লাগে না।"],
      ]
    : [
        ["Photos stay on your phone", "The leaf photo is checked on the phone itself and never sent anywhere."],
        ["The photo check is being tested", "It doesn’t name one disease, it shows a few it may be. Don’t give medicine based on it alone."],
        ["To be sure, call 16123", "Call the agriculture call centre on 16123, or ask your upazila agriculture office."],
        ["Free", "Using the app needs no money and no account."],
      ];
  const shotAlt = (title: string) => (bn ? `ফসলবন্ধু অ্যাপ: ${title}` : `The ফসলবন্ধু app: ${title}`);
  const apkMeta = bn
    ? `সংস্করণ ${bnDigits(APK.versionName)} · ${bnDigits(APK_MB)} MB · অ্যান্ড্রয়েড ৭ বা নতুন · নামাতে Futels অ্যাকাউন্টে লগইন লাগবে`
    : `Version ${APK.versionName} · ${APK_MB} MB · Android 7 or newer · Downloading needs a Futels login`;

  return (
    <div className="futels-marketing agri" lang={lang}>
      <AgriStandaloneToApp />
      <SiteNav lang={lang} />
      <header className="agri-hero">
        <div className="wrap agri-hero-grid">
          <div className="agri-hero-copy">
            <p className="agri-chip">
              {/* eslint-disable-next-line @next/next/no-img-element -- a small static SVG */}
              <img src="/icons/products/futels-agriculture-mark.svg" alt="" width={30} height={30} />
              ফসলবন্ধু · <span className="agri-latin">Futels Agriculture</span>
            </p>
            <h1 className="agri-h1">
              {bn ? (
                <>আবহাওয়া, রোগ আর বাজারদর, <em>এক অ্যাপে।</em></>
              ) : (
                <>Weather, crop diseases and prices, <em>in one app.</em></>
              )}
            </h1>
            <p className="agri-lead">
              {bn
                ? "আপনার ইউনিয়ন বা ওয়ার্ডের আবহাওয়া, ধানের রোগ চেনার গাইড, পাতার ছবি দেখে রোগ চেনা আর আজকের সরকারি বাজারদর। বিনামূল্যে, পুরোটা বাংলায়।"
                : "Weather for your union or ward, a guide to rice diseases, checking a leaf from a photo and today’s government market prices. Free, and all in Bangla."}
            </p>
            <div className="agri-ctas">
              <a className="agri-btn agri-btn-green" href={APP_HREF}>
                {bn ? "ওয়েবে খুলুন" : "Open in your browser"} <Icon>{ARROW}</Icon>
              </a>
              <a className="agri-btn agri-btn-line" href="#agri-get">
                <Icon>{DOWNLOAD}</Icon> {bn ? "অ্যান্ড্রয়েড অ্যাপ" : "Android app"}
              </a>
            </div>
            <ul className="agri-facts">
              <li>{bn ? "বিনামূল্যে" : "Free"}</li>
              <li>{bn ? "পাতার ছবি ফোনেই থাকে" : "Leaf photos stay on your phone"}</li>
              <li>{bn ? "ফোনে বা কম্পিউটারে" : "On a phone or a computer"}</li>
            </ul>
            <GuideLink slug="futels-agriculture" lang={lang} className="agri-guide" />
          </div>
          <div className="agri-art" aria-hidden="true">
            {/* The ফসলবন্ধু sprout as a glass tile, rendered in Blender (brand/home-3d) on this page's cream. */}
            {/* eslint-disable-next-line @next/next/no-img-element -- one static picture, two sizes */}
            <img
              className="agri-tile"
              src="/media/agriculture/tile-960.webp"
              srcSet="/media/agriculture/tile-560.webp 560w, /media/agriculture/tile-960.webp 960w"
              sizes="(max-width: 760px) 270px, 460px"
              alt=""
              width={960}
              height={960}
              fetchPriority="high"
            />
            <Phone src="/media/agriculture/home.webp" alt="" className="agri-hero-phone" eager />
          </div>
        </div>
      </header>

      <main>
        <section className="agri-sec agri-sage" aria-labelledby="agri-what" {...later(650, 690)}>
          <div className="wrap">
            <p className="agri-eyebrow">{bn ? "যা করে" : "What it does"}</p>
            <h2 id="agri-what" className="agri-h2">{bn ? "খেতের দরকারি চার কাজ, এক জায়গায়" : "Four things a farmer needs, in one place"}</h2>
            <div className="agri-cards">
              {features.map((f) => (
                <article key={f.shot} className="agri-card">
                  <div className="agri-card-shot">
                    <Phone src={`/media/agriculture/${f.shot}.webp`} alt={shotAlt(f.title)} />
                  </div>
                  <div className="agri-card-text">
                    <h3>{f.title}</h3>
                    <p>{f.text}</p>
                    {f.tag ? <span className="agri-tag">{f.tag}</span> : null}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="agri-sec" aria-labelledby="agri-how" {...later(750, 340)}>
          <div className="wrap">
            <p className="agri-eyebrow">{bn ? "কীভাবে চলে" : "How it works"}</p>
            <h2 id="agri-how" className="agri-h2">{bn ? "শুরু করতে এক মিনিটও লাগে না" : "Getting started takes under a minute"}</h2>
            <ol className="agri-steps">
              {steps.map(([title, text], i) => (
                <li key={title} className="agri-step">
                  <span className="agri-num" aria-hidden="true">{bn ? bnDigits(i + 1) : i + 1}</span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="agri-get-wrap" aria-labelledby="agri-get" {...later(420, 550)}>
          <div className="wrap">
            <div className="agri-panel">
              <div>
                <h2 id="agri-get" className="agri-h2">{bn ? "ফসলবন্ধু ফোনে রাখুন" : "Keep ফসলবন্ধু on your phone"}</h2>
                <p className="agri-panel-text">
                  {bn
                    ? "অ্যান্ড্রয়েড ফোনে অ্যাপটি নামিয়ে নিন। আইফোন বা কম্পিউটারে ওয়েবেই চালাতে পারবেন, কিছু নামাতে হয় না।"
                    : "Get the app on an Android phone. On an iPhone or a computer, use it in the browser: nothing to install."}
                </p>
                <div className="agri-ctas">
                  <a className="agri-btn agri-btn-white" href={APK_HREF}>
                    <Icon>{DOWNLOAD}</Icon> {bn ? "অ্যান্ড্রয়েড অ্যাপ নামান (APK)" : "Download the Android app (APK)"}
                  </a>
                  <a className="agri-btn agri-btn-ghost" href={APP_HREF}>{bn ? "ওয়েবে খুলুন" : "Open in your browser"}</a>
                </div>
                <p className="agri-panel-meta">{apkMeta}</p>
              </div>
              <Phone src="/media/agriculture/home.webp" alt="" className="agri-panel-phone" />
            </div>
          </div>
        </section>

        <section className="agri-sec agri-know" aria-labelledby="agri-know" {...later(890, 340)}>
          <div className="wrap">
            <p className="agri-eyebrow">{bn ? "জেনে রাখুন" : "Good to know"}</p>
            <h2 id="agri-know" className="agri-h2">{bn ? "ব্যবহারের আগে" : "Before you use it"}</h2>
            <div className="agri-know-grid">
              {know.map(([title, text], i) => (
                <div key={title} className="agri-know-card">
                  <span className="agri-know-icon"><Icon>{KNOW_ICONS[i]}</Icon></span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter lang={lang} product="Agriculture" icon="futels-agriculture" instagram="agriculture" />
    </div>
  );
}
