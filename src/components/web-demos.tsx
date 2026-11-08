import type { Lang } from "@/lib/i18n-paths";

// Small looping illustrations for the Futels Web service tabs. Plain HTML + CSS keyframes
// (marketing.css, "fw-demo"): no JavaScript of their own, they only play while on screen
// (web-explorer.tsx sets data-play) and stand still for people who prefer reduced motion.
// They show how a service works, never results: anything that looks like data is marked
// "Example", and there are no real brands, rankings or numbers in them.

export type DemoWords = {
  example: string;
  build: { caption: string; devices: [string, string, string] };
  design: { caption: string; shop: string; order: string };
  marketing: { caption: string; query: string };
  run: { caption: string; pay: string; methods: [string, string, string]; paid: string; via: string };
};

export const DEMO_WORDS: Record<Lang, DemoWords> = {
  en: {
    example: "Example",
    build: { caption: "One website, every screen", devices: ["Computer", "Tablet", "Phone"] },
    design: { caption: "Your colours, your style", shop: "Your shop", order: "Order now" },
    marketing: { caption: "Moving up in search results", query: "school software in Sylhet" },
    run: { caption: "Online payments, safely", pay: "Pay ৳1,500", methods: ["bKash", "Nagad", "Card"], paid: "Payment received", via: "through SSLCOMMERZ" },
  },
  bn: {
    example: "উদাহরণ",
    build: { caption: "একটাই ওয়েবসাইট, সব স্ক্রিনে", devices: ["কম্পিউটার", "ট্যাবলেট", "ফোন"] },
    design: { caption: "আপনার রং, আপনার স্টাইল", shop: "আপনার দোকান", order: "অর্ডার করুন" },
    marketing: { caption: "সার্চে ওপরে ওঠা", query: "সিলেটে স্কুল সফটওয়্যার" },
    run: { caption: "নিরাপদে অনলাইন পেমেন্ট", pay: "৳১,৫০০ পরিশোধ করুন", methods: ["বিকাশ", "নগদ", "কার্ড"], paid: "টাকা পাওয়া গেছে", via: "SSLCOMMERZ-এর মাধ্যমে" },
  },
};

function Frame({ caption, example, children, kind }: { caption: string; example: string; children: React.ReactNode; kind: string }) {
  return (
    <figure className={`fw-demo fw-demo-${kind}`} aria-hidden="true">
      <div className="fw-demo-stage">
        <span className="fw-demo-tag">{example}</span>
        {children}
      </div>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

/** A browser window that narrows from computer to tablet to phone; its page re-flows. */
export function BuildDemo({ w }: { w: DemoWords }) {
  return (
    <Frame kind="build" caption={w.build.caption} example={w.example}>
      <div className="db-devices">
        {w.build.devices.map((d) => <span key={d}>{d}</span>)}
      </div>
      <div className="db-frame">
        <div className="db-bar"><i /><i /><i /><span className="db-url">yourbusiness.com.bd</span></div>
        <div className="db-page">
          <div className="db-nav"><b /><span /><span /></div>
          <div className="db-hero"><span /><span /><b /></div>
          <div className="db-grid"><i /><i /><i /></div>
        </div>
      </div>
    </Frame>
  );
}

/** A small shop card trying on three colour themes. */
export function DesignDemo({ w }: { w: DemoWords }) {
  return (
    <Frame kind="design" caption={w.design.caption} example={w.example}>
      <div className="dd-card">
        <div className="dd-img"><span /></div>
        <p className="dd-title">{w.design.shop}</p>
        <span className="dd-line" />
        <span className="dd-line dd-short" />
        <span className="dd-btn">{w.design.order}</span>
      </div>
      <div className="dd-swatches"><i /><i /><i /><b /></div>
    </Frame>
  );
}

/** A search results list where "your" site moves up from fourth to second place. */
export function MarketingDemo({ w }: { w: DemoWords }) {
  return (
    <Frame kind="marketing" caption={w.marketing.caption} example={w.example}>
      <div className="dm-search"><svg viewBox="0 0 20 20" width="14" height="14"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M13 13l4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>{w.marketing.query}</div>
      <ol className="dm-results">
        <li className="dm-r dm-r1"><span className="dm-url" /><span className="dm-t" /></li>
        <li className="dm-r dm-r2"><span className="dm-url" /><span className="dm-t" /></li>
        <li className="dm-r dm-r3"><span className="dm-url" /><span className="dm-t" /></li>
        <li className="dm-r dm-you"><span className="dm-url dm-url-you">yourbusiness.com.bd</span><span className="dm-t" /><em aria-hidden="true">↑</em></li>
      </ol>
    </Frame>
  );
}

/** A checkout: pick bKash, Nagad or card, pay, "Payment received". */
export function RunDemo({ w }: { w: DemoWords }) {
  return (
    <Frame kind="run" caption={w.run.caption} example={w.example}>
      <div className="dr-card">
        <p className="dr-lock"><svg viewBox="0 0 16 16" width="11" height="11"><rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor" /><path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>https://</p>
        <div className="dr-methods">
          {w.run.methods.map((m) => <span key={m}>{m}</span>)}
          <b />
        </div>
        <span className="dr-pay">{w.run.pay}</span>
        <p className="dr-via">{w.run.via}</p>
        <div className="dr-done">
          <svg viewBox="0 0 24 24" width="28" height="28"><circle cx="12" cy="12" r="11" fill="currentColor" /><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <span>{w.run.paid}</span>
        </div>
      </div>
    </Frame>
  );
}
