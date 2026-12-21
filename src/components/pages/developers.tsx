import { CodeBlock } from "@/components/docs/code-block";
import { ProductHero } from "@/components/product-hero";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { href, type Lang } from "@/lib/i18n";
import { API_PLANS, COST } from "@/lib/api/plans";
import { PATHS } from "@/lib/api/paths";
import { highlight, type Lang as CodeLang } from "@/lib/docs-highlight";
import { taka } from "@/lib/store";
import "@/app/marketing.css";
import "@/app/marketing-developers.css";
import "@/app/marketing-api-docs.css";

// futels.com/developers: the paid Futels API, the AI connector and the plugins, with the docs a developer needs.
// Code stays in English in both languages; the words around it are in the page's language.

const ORIGIN = "https://www.futels.com";
const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
const n = (value: number, bn: boolean) => (bn ? value.toLocaleString("en-IN").replace(/\d/g, (d) => BN_DIGITS[Number(d)]) : value.toLocaleString("en"));

type Words = { en: string; bn: string };
const w = (en: string, bn: string): Words => ({ en, bn });

const PRODUCTS: { icon: string; name: string; text: Words; tools: string[] }[] = [
  { icon: "futels-climate", name: "Futels Climate", text: w("Weather now, 7-day forecast, heat/cold/rain/wind warnings and PM2.5 air quality for all 64 districts.", "৬৪ জেলার এখনকার আবহাওয়া, ৭ দিনের পূর্বাভাস, গরম/ঠান্ডা/বৃষ্টি/ঝড়ের সতর্কতা আর বাতাসের মান (PM2.5)।"), tools: ["get_weather", "get_air_quality", "list_districts"] },
  { icon: "futels-shield", name: "Futels Shield", text: w("Send an SMS, chat message or link; get back safe, suspicious or dangerous, with the reasons in Bangla and English.", "এসএমএস, মেসেজ বা লিংক পাঠান; উত্তর পাবেন নিরাপদ, সন্দেহজনক নাকি বিপজ্জনক, কারণসহ বাংলা ও ইংরেজিতে।"), tools: ["check_scam"] },
  { icon: "futels-security", name: "Futels Security", text: w("Check any public website's HTTPS, certificate, security headers, cookies and email protection. Score, grade and what to fix.", "যেকোনো ওয়েবসাইটের HTTPS, সার্টিফিকেট, সিকিউরিটি হেডার, কুকি আর ইমেইল সুরক্ষা যাচাই। স্কোর, গ্রেড আর কী ঠিক করতে হবে।"), tools: ["check_website_security"] },
  { icon: "futels-library", name: "Futels Library", text: w("Search books (and which are free to read), Bangla classics, and research papers and theses.", "বই খুঁজুন (কোনগুলো ফ্রি পড়া যায় সহ), বাংলা ক্লাসিক, গবেষণাপত্র আর থিসিস।"), tools: ["search_books", "search_bangla_classics", "search_papers"] },
  { icon: "futels-agriculture", name: "Futels Agriculture", text: w("Today's Dhaka retail and wholesale prices of rice, vegetables, fish and meat from DAM.", "কৃষি বিপণন অধিদপ্তরের আজকের ঢাকার খুচরা ও পাইকারি দাম: চাল, সবজি, মাছ, মাংস।"), tools: ["get_market_prices"] },
];

const FAQ: [Words, Words][] = [
  [w("How do I pay?", "কীভাবে টাকা দেবো?"), w("Ask to buy and we reply with the payment details (bKash or bank transfer). Your key arrives by email once the payment is in, usually the same day. Online card payment is coming.", "কিনতে চাই লিখে পাঠান, আমরা টাকা পাঠানোর তথ্য (বিকাশ বা ব্যাংক) জানাবো। টাকা পৌঁছালে সাধারণত সেদিনই ইমেইলে কী পাঠিয়ে দিই। অনলাইনে কার্ডে পেমেন্ট শিগগিরই আসছে।")],
  [w("Is there a free trial?", "ফ্রি ট্রায়াল আছে?"), w("The API itself is paid only. You can try every product free on its own page first, and the weather box and Chrome extension are free.", "API শুধু পেইড। তবে প্রতিটা প্রোডাক্ট তার নিজের পাতায় আগে ফ্রি চালিয়ে দেখতে পারেন, আর আবহাওয়ার বক্স ও Chrome এক্সটেনশন ফ্রি।")],
  [w("What happens at the daily limit?", "দিনের সীমা শেষ হলে কী হয়?"), w("Calls get 429 daily_limit until midnight Bangladesh time. Nothing is charged extra. Move to a bigger plan any time.", "বাংলাদেশ সময় রাত ১২টা পর্যন্ত কল 429 daily_limit পাবে। বাড়তি কোনো টাকা কাটা হয় না। যেকোনো সময় বড় প্ল্যানে যেতে পারেন।")],
  [w("Why aren't Futels AI and Futels Education in the API?", "Futels AI আর Futels Education API-তে নেই কেন?"), w("Futels Education holds schools' and coaching centres' private student data, so it will never be opened to outside apps. Futels AI costs us money on every answer; it will come as its own plan.", "Futels Education-এ স্কুল আর কোচিং সেন্টারের ছাত্রছাত্রীদের ব্যক্তিগত তথ্য থাকে, তাই এটা কখনো বাইরের অ্যাপের জন্য খোলা হবে না। Futels AI-এর প্রতিটা উত্তরে আমাদের খরচ হয়; এটা আলাদা প্ল্যান হিসেবে আসবে।")],
  [w("Do I have to credit the data sources?", "তথ্যের উৎসের নাম দিতে হবে?"), w("Yes, where the source's licence asks for it: weather “Data from MET Norway (CC BY 4.0)”, air quality “Contains modified Copernicus Atmosphere Monitoring Service information”. Every answer names its source.", "হ্যাঁ, যেখানে উৎসের লাইসেন্স চায়: আবহাওয়ায় “Data from MET Norway (CC BY 4.0)”, বাতাসের মানে “Contains modified Copernicus Atmosphere Monitoring Service information”। প্রতিটা উত্তরে উৎসের নাম থাকে।")],
  [w("Is my data kept?", "আমার তথ্য কি রাখা হয়?"), w("We count calls per key per day for billing. The text you send for a scam check and the sites you check are not stored.", "বিলের জন্য প্রতিদিন প্রতিটা কী-এর কল গুনি। প্রতারণা যাচাইয়ের লেখা আর যেসব সাইট যাচাই করেন, সেগুলো জমা রাখি না।")],
];

const CURL = `curl -X POST ${ORIGIN}/api/v1/shield/check \\
  -H "Authorization: Bearer ftl_live_YOUR_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"text": "আপনার বিকাশ অ্যাকাউন্ট বন্ধ হবে, এখনই পিন দিন bkash-verify.xyz", "lang": "bn"}'`;

const ANSWER = `{
  "verdict": "dangerous",
  "score": 100,
  "links": ["bkash-verify.xyz"],
  "reasons": [
    { "id": "brand-in-host", "points": 60, "title": "ভুয়া বিকাশ ঠিকানা মনে হচ্ছে", "detail": "…" },
    { "id": "ask-secret", "points": 45, "title": "পিন, ওটিপি বা পাসওয়ার্ড চাওয়া হচ্ছে", "detail": "…" }
  ],
  "advice": ["লিংকে ক্লিক করবেন না, কোনো তথ্য দেবেন না।", "…"]
}`;

const JS = `const res = await fetch("${ORIGIN}/api/v1/climate/forecast?district=sylhet", {
  headers: { Authorization: \`Bearer \${process.env.FUTELS_API_KEY}\` },
});
const { now, days, warnings } = await res.json();
console.log(now.temp, now.condition, warnings);`;

const EMBED = `<iframe src="${ORIGIN}/embed/climate?district=sylhet&lang=bn&days=4"
  title="আবহাওয়া: Futels Climate" loading="lazy"
  style="width:100%;max-width:440px;height:232px;border:0;border-radius:20px"></iframe>`;

function guessLang(code: string): CodeLang {
  if (code.startsWith("<")) return "html";
  if (code.startsWith("{")) return "json";
  if (code.startsWith("curl") || code.startsWith("claude")) return "shell";
  return "js";
}

function Code({ children, label, bn }: { children: string; label: string; bn: boolean }) {
  return <CodeBlock samples={[{ label, code: children, tokens: highlight(children, guessLang(children)) }]} title={label} copyLabel={bn ? "কপি" : "Copy"} copiedLabel={bn ? "কপি হয়েছে" : "Copied"} />;
}

export function DevelopersPage({ lang }: { lang: Lang }) {
  const bn = lang === "bn";
  const t = (words: Words) => (bn ? words.bn : words.en);
  const to = (path: string) => href(lang, path);
  const buy = to("/contact?topic=api");

  return (
    <div className="futels-marketing" lang={lang}>
      <SiteNav lang={lang} />
      <main id="top" className="band band-light legal-sec dev-page">
        <div className="wrap">
          <ProductHero
            icon="futels-developer" name="Futels API" color="#3b3a8f"
            chip={bn ? "ডেভেলপারদের জন্য" : "For developers"} chipClass="chip-in-development"
            title={bn ? "Futels-কে আপনার অ্যাপ, ওয়েবসাইট আর AI-তে আনুন" : "Put Futels in your app, website and AI assistant"}
            intro={bn
              ? "এক কী দিয়ে Futels Climate, Shield, Security, Library আর Agriculture: সহজ REST API, ChatGPT/Claude-এর মতো AI অ্যাপের জন্য কানেক্টর, আর ওয়েবসাইট, WordPress ও Chrome-এর প্লাগইন। বাংলাদেশের জন্য বানানো, উত্তর বাংলা ও ইংরেজিতে।"
              : "One key for Futels Climate, Shield, Security, Library and Agriculture: a simple REST API, a connector for AI apps like Claude and ChatGPT, and plugins for websites, WordPress and Chrome. Made for Bangladesh, with answers in Bangla and English."}
          >
            <a className="pill pill-dark pill-lg" href={buy}>{bn ? "API কী কিনতে চাই" : "Ask to buy a key"}</a>
            <a className="pill pill-soft pill-lg" href={to("/developers/docs")}>{bn ? "ডকুমেন্টেশন" : "Read the docs"}</a>
          </ProductHero>

          <section aria-labelledby="dev-what">
            <h2 id="dev-what" className="fw-section-title">{bn ? "কী কী পাবেন" : "What you can use"}</h2>
            <div className="dev-products">
              {PRODUCTS.map((p) => (
                <article key={p.name} className="dev-product">
                  {/* eslint-disable-next-line @next/next/no-img-element -- small static SVG */}
                  <img src={`/icons/products/${p.icon}.svg`} alt="" width={44} height={44} />
                  <h3>{p.name}</h3>
                  <p>{t(p.text)}</p>
                  <p className="dev-tools">{p.tools.map((tool) => <code key={tool}>{PATHS[tool].split(" ")[1].split("?")[0].replace("/api/v1", "")}</code>)}</p>
                </article>
              ))}
            </div>
          </section>

          <section aria-labelledby="dev-plugins">
            <h2 id="dev-plugins" className="fw-section-title">{bn ? "প্লাগইন" : "Plugins"}</h2>
            <div className="dev-plugins">
              <article className="dev-plugin dev-plugin-wide">
                <div>
                  <p className="dev-tag dev-tag-free">{bn ? "ফ্রি" : "Free"}</p>
                  <h3>{bn ? "যেকোনো ওয়েবসাইটে আবহাওয়ার বক্স" : "Weather box for any website"}</h3>
                  <p>{bn ? "নিউজ সাইট, স্কুল, দোকান: নিচের কোডটা পেস্ট করুন, যেকোনো জেলার আবহাওয়া দেখাবে। district, lang (bn/en), theme (light/dark), days (০-৬) বদলাতে পারেন।" : "News sites, schools, shops: paste this code to show any district's weather. Change district, lang (bn/en), theme (light/dark) and days (0-6)."}</p>
                  <Code bn={bn} label="HTML">{EMBED}</Code>
                </div>
                <iframe className="dev-embed-preview" src={`/embed/climate?district=sylhet&lang=${lang}&days=4`} title={bn ? "আবহাওয়ার বক্সের নমুনা" : "Weather box preview"} loading="lazy" />
              </article>
              <article className="dev-plugin">
                <p className="dev-tag">WordPress</p>
                <h3>{bn ? "WordPress প্লাগইন" : "WordPress plugin"}</h3>
                <p>{bn ? "[futels_climate] দিয়ে আবহাওয়া (ফ্রি), সাইডবার উইজেট, আর [futels_scam_check] দিয়ে পাঠকদের জন্য প্রতারণা যাচাইয়ের বক্স (API কী লাগবে)।" : "[futels_climate] for the weather (free), a sidebar widget, and [futels_scam_check], a scam check box for your readers (needs an API key)."}</p>
                <a className="pill pill-soft" href="/plugins/futels-wordpress.zip" download>{bn ? "নামান (.zip)" : "Download (.zip)"}</a>
              </article>
              <article className="dev-plugin">
                <p className="dev-tag dev-tag-free">{bn ? "ফ্রি" : "Free"}</p>
                <h3>{bn ? "Chrome এক্সটেনশন" : "Chrome extension"}</h3>
                <p>{bn ? "যেকোনো লিংকে রাইট-ক্লিক করে বা মেসেজ পেস্ট করে প্রতারণা যাচাই, আর আপনার জেলার আবহাওয়া। যাচাই কম্পিউটারেই হয়, কিছু পাঠানো হয় না।" : "Right-click any link, or paste a message, to check it for scams, plus your district's weather. The check runs on your computer; nothing is sent."}</p>
                <a className="pill pill-soft" href="/plugins/futels-shield-chrome.zip" download>{bn ? "নামান (.zip)" : "Download (.zip)"}</a>
                <p className="dev-small">{bn ? "Chrome Web Store-এ আসছে। এখন: zip খুলে chrome://extensions-এ Developer mode চালু করে “Load unpacked”।" : "Coming to the Chrome Web Store. For now: unzip, open chrome://extensions, turn on Developer mode and choose “Load unpacked”."}</p>
              </article>
              <article className="dev-plugin">
                <p className="dev-tag">MCP</p>
                <h3>{bn ? "AI অ্যাপের কানেক্টর" : "AI assistant connector"}</h3>
                <p>{bn ? "ChatGPT, Claude, Cursor বা নিজের AI এজেন্টকে বলুন “কাল সিলেটে বৃষ্টি হবে?” বা “এই এসএমএসটা কি প্রতারণা?”, উত্তর আসবে Futels থেকে। ChatGPT আর claude.ai-তে Futels অ্যাকাউন্টে লগইন করলেই হয়। পেইড প্ল্যান লাগবে।" : "Ask ChatGPT, Claude, Cursor or your own agent “Will it rain in Sylhet tomorrow?” or “Is this SMS a scam?” and the answer comes from Futels. In ChatGPT and claude.ai you just sign in with your Futels account. Needs a paid plan."}</p>
                <a className="pill pill-soft" href={`${to("/developers/docs")}#mcp`}>{bn ? "যোগ করার নিয়ম" : "How to add it"}</a>
              </article>
            </div>
          </section>

          <section aria-labelledby="dev-plans">
            <h2 id="dev-plans" className="fw-section-title">{bn ? "প্ল্যান ও দাম" : "Plans and prices"}</h2>
            <p className="dev-lead">
              {bn
                ? `প্রতিটা কল ${n(COST.basic, true)} ইউনিট, ওয়েবসাইট নিরাপত্তা যাচাই ${n(COST.securityScan, true)} ইউনিট। ইউনিট প্রতিদিন বাংলাদেশ সময় রাত ১২টায় নতুন করে শুরু হয়। সব প্ল্যানে সব প্রোডাক্ট।`
                : `Each call is ${COST.basic} unit; a website security check is ${COST.securityScan}. Units start again every midnight, Bangladesh time. Every plan has every product.`}
            </p>
            <div className="work-grid dev-plan-grid">
              {API_PLANS.map((plan, i) => (
                <article key={plan.id} className={`work-card dev-plan${i === 1 ? " dev-plan-pick" : ""}`}>
                  <h3 className="work-name">{bn ? plan.nameBn : plan.name}</h3>
                  <p className="dev-price"><strong>{taka(plan.priceBdt, bn)}</strong> {bn ? "/ মাস" : "/ month"}</p>
                  <ul className="work-highlights">
                    <li>{bn ? `দিনে ${n(plan.daily, true)} ইউনিট` : `${n(plan.daily, false)} units a day`}</li>
                    <li>{bn ? `সেকেন্ডে ${n(plan.perSecond, true)}টা কল` : `${plan.perSecond} calls a second`}</li>
                    <li>{bn ? "REST API আর AI কানেক্টর" : "REST API and AI connector"}</li>
                    <li>{bn ? "WordPress-এ প্রতারণা যাচাই" : "Scam check in WordPress"}</li>
                  </ul>
                  <a className={`pill ${i === 1 ? "pill-dark" : "pill-soft"} card-link`} href={buy}>{bn ? "কিনতে চাই" : "Ask to buy"}</a>
                </article>
              ))}
            </div>
            <p className="dev-small">{bn ? "মাসে মাসে, কোনো চুক্তি নেই। আরও বেশি লাগলে লিখুন। টাকা পাঠানো হয় বিকাশ বা ব্যাংকে; কার্ডে অনলাইন পেমেন্ট আসছে।" : "Month to month, no contract. Need more? Write to us. Payment by bKash or bank transfer; online card payment is coming."}</p>
          </section>

          <section id="docs" className="dev-docs" aria-labelledby="dev-docs-title">
            <h2 id="dev-docs-title" className="fw-section-title">{bn ? "ডকুমেন্টেশন" : "Documentation"}</h2>
            <p className="dev-lead">
              {bn ? "মূল ঠিকানা " : "Base URL "}<code>{ORIGIN}/api/v1</code>.{" "}
              {bn ? "প্রতিটা রিকোয়েস্টে কী পাঠান " : "Send your key with every request as "}<code>Authorization: Bearer ftl_live_…</code>
              {bn ? "। প্রতিটা ঠিকানার প্যারামিটার, উত্তর, সীমা আর ভুলের তালিকা পুরো ডকুমেন্টেশনে।" : ". Every endpoint's parameters and answers, the limits and the error codes are in the full documentation."}
            </p>
            <div className="dev-two">
              <Code bn={bn} label={bn ? "প্রতারণা যাচাই (curl)" : "Scam check (curl)"}>{CURL}</Code>
              <Code bn={bn} label={bn ? "উত্তর" : "Answer"}>{ANSWER}</Code>
            </div>
            <Code bn={bn} label={bn ? "আবহাওয়া (JavaScript)" : "Weather (JavaScript)"}>{JS}</Code>
            <div className="dev-doc-links">
              <a href={to("/developers/docs")}><strong>{bn ? "পুরো ডকুমেন্টেশন" : "Full documentation"}</strong><span>{bn ? "শুরু, অথেন্টিকেশন, সীমা, ভুল" : "Quickstart, auth, limits, errors"}</span></a>
              <a href={`${to("/developers/docs")}#weather`}><strong>{bn ? "API রেফারেন্স" : "API reference"}</strong><span>{bn ? "cURL, JavaScript, Python-এ নমুনা" : "Samples in cURL, JavaScript, Python"}</span></a>
              <a href={`${to("/developers/docs")}#mcp`}><strong>{bn ? "AI কানেক্টর" : "AI connector"}</strong><span>ChatGPT, Claude, Cursor</span></a>
              <a href={`${to("/developers/docs")}#changelog`}><strong>{bn ? "পরিবর্তনের তালিকা" : "Changelog"}</strong><span>{bn ? "নতুন কী এলো" : "What's new"}</span></a>
            </div>
          </section>

          <section className="sec-faq" aria-labelledby="dev-faq">
            <h2 id="dev-faq" className="fw-section-title">{bn ? "প্রশ্ন" : "Questions"}</h2>
            {FAQ.map(([q, a]) => (
              <details key={q.en}>
                <summary>{t(q)}</summary>
                <p>{t(a)}</p>
              </details>
            ))}
          </section>

          <section className="work-cta" aria-labelledby="dev-cta">
            <h2 id="dev-cta">{bn ? "আপনার কী নিন" : "Get your key"}</h2>
            <p>{bn ? "কী বানাতে চান আর কোন প্ল্যান লাগবে লিখুন। আমরা টাকা পাঠানোর তথ্য জানাবো, তারপর কী পাঠিয়ে দেবো।" : "Tell us what you're building and which plan you need. We'll send the payment details, then your key."}</p>
            <a className="pill pill-dark pill-lg" href={buy}>{bn ? "API কী কিনতে চাই" : "Ask to buy a key"}</a>
          </section>
        </div>
      </main>
      <SiteFooter lang={lang} product="API" icon="futels-developer" />
    </div>
  );
}
