/* eslint-disable @next/next/no-img-element -- small WebP files, already the right size (public/media/web) */
import type { ReactNode } from "react";
import type { SampleSite, SampleWords } from "@/lib/web-examples";

/**
 * The sample website on /futels-web, drawn in HTML so it stays sharp at every size and can carry the
 * visitor's own business name. Every length is a multiple of --u (one unit of the drawing), set by
 * whatever holds it: the orange panel, or a row of the list on phones. `on` says which services are
 * chosen; each one adds its own piece. It is a picture: the holder hides it from screen readers.
 */
export type SampleProps = { site: SampleSite; name: string; words: SampleWords; on: (service: string) => boolean };

/** How wide the browser window is: "Works on every screen" narrows it to a tablet and a phone, and back. */
export type Fit = "wide" | "tablet" | "phone";

const ADDRESS = "yourbusiness.com.bd";

const GLYPHS: Record<string, string> = {
  lock: "M7 11V8a5 5 0 0 1 10 0v3M5.5 11h13v9h-13z",
  bolt: "M13 2L4 14h7l-1 8 9-12h-7z",
  bag: "M5 8h14l-1 12H6zM9 10V7a3 3 0 0 1 6 0v3",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c.9-3.6 3.9-5.5 7.5-5.5s6.6 1.9 7.5 5.5",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20.5 20.5L16 16",
  home: "M4 11l8-7 8 7v9H4zM10 20v-6h4v6",
  bell: "M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5h4",
  check: "M5 12.5l4.5 4.5L19 7.5",
  plus: "M12 5v14M5 12h14",
  pen: "M4 20l1-4L16 5l3 3L8 19zM14 7l3 3",
  calendar: "M4 6h16v14H4zM4 10.5h16M8.5 3.5v4M15.5 3.5v4",
  star: "M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1.1 5.9L12 16.8l-5.3 2.9 1.1-5.9L3.5 9.7l5.9-.8z",
  computer: "M3 5h18v11H3zM9 20h6",
  tablet: "M6 3h12v18H6z",
  phone: "M8 3h8v18H8z",
};

function Glyph({ name }: { name: string }) {
  return <svg className="smp-g" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={GLYPHS[name]} /></svg>;
}

const flag = (on: boolean) => (on ? "" : undefined);
const initial = (name: string) => Array.from(name.trim())[0]; // whole characters, so an emoji isn't cut in half
const photo = (file: string) => `/media/web/${file}.webp`;

/** The browser's top bar, like the one in the Futels Web icon: live address, lock and speed. */
function Bar({ words, on }: Pick<SampleProps, "words" | "on">) {
  return (
    <div className="smp-bar">
      <span className="smp-dots"><i /><i /><i /></span>
      <span className="smp-url">
        <span className="smp-lock" data-on={flag(on("security"))}><Glyph name="lock" /></span>
        <span className="smp-address">{ADDRESS}</span>
        <span className="smp-live" data-on={flag(on("web-development"))}>{words.live}</span>
        <span className="smp-bolt" data-on={flag(on("speed"))}><Glyph name="bolt" /></span>
      </span>
      <span className="smp-screens" data-on={flag(on("responsive-design"))}><Glyph name="computer" /><Glyph name="tablet" /><Glyph name="phone" /></span>
      <span className="smp-load" data-on={flag(on("speed"))} />
    </div>
  );
}

function Items({ site, count }: { site: SampleSite; count: number }) {
  return (
    <div className="smp-items">
      {site.items.slice(0, count).map((item) => (
        <div className="smp-item" key={item.name}>
          {item.image ? <img src={photo(item.image)} alt="" width={400} height={350} decoding="async" /> : <span className="smp-tile"><Glyph name={item.icon ?? "star"} /></span>}
          <span>{item.name}</span>
          {item.price && <b>{item.price}</b>}
        </div>
      ))}
    </div>
  );
}

/** The website in a browser window. Its four parts sit where the four blocks of the Futels Web icon are. */
export function SampleWindow({ site, name, words, on, fit = "wide", children }: SampleProps & { fit?: Fit; children?: ReactNode }) {
  const shop = site.kind !== "school";
  return (
    <div className="smp-win" data-kind={site.kind} data-fit={fit}>
      <Bar words={words} on={on} />
      <div className="smp-site">
        <img key={site.kind} className="smp-photo" src={photo(site.kind)} alt="" width={720} height={900} />
        <div className="smp-main">
          <div className="smp-nav">
            <b className="smp-name">{name}</b>
            <span className="smp-menu">{site.menu.map((item) => <span key={item}>{item}</span>)}</span>
            {shop && <span className="smp-bag" data-full={flag(on("frontend"))}><Glyph name="bag" /></span>}
            <span className="smp-user" data-on={flag(on("backend"))}><Glyph name="user" /></span>
          </div>
          <p className="smp-title">{site.title}</p>
          <div className="smp-lines" data-steps={flag(on("ui-ux"))}>
            <p className="smp-text">{site.text}</p>
            <p className="smp-steps">{site.steps.map((step, i) => <span key={step}><i>{words.numbers[i]}</i>{step}</span>)}</p>
          </div>
          <span className="smp-btn" data-press={flag(on("frontend"))}>
            {site.button}
            <svg className="smp-cursor" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 2.5l14 8.5-6.2 1.3 3.7 7-3 1.6-3.7-7L5 18.5z" fill="#121212" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" /></svg>
          </span>
          <Items site={site} count={3} />
        </div>
      </div>
      {children}
    </div>
  );
}

/** The same website on a phone, or the Android app, with the payment sheet over either. */
export function SamplePhone({ site, name, words, on }: SampleProps) {
  return (
    <div className="smp-phone" data-kind={site.kind}>
      <div className="smp-screen">
        <div className="smp-m" data-off={flag(on("android"))}>
          <div className="smp-m-nav"><b className="smp-name">{name}</b><Glyph name={site.kind === "school" ? "search" : "bag"} /></div>
          <img key={site.kind} className="smp-photo" src={photo(site.kind)} alt="" width={720} height={900} />
          <p className="smp-title">{site.title}</p>
          <p className="smp-text">{site.text}</p>
          <span className="smp-btn">{site.button}</span>
          <Items site={site} count={2} />
        </div>
        <div className="smp-app" data-on={flag(on("android"))}>
          <div className="smp-app-top"><i className="smp-face">{initial(name)}</i><b className="smp-name">{name}</b><Glyph name="bell" /></div>
          <div className="smp-app-find"><Glyph name="search" />{words.search}</div>
          <div className="smp-app-card"><img key={site.kind} src={photo(site.kind)} alt="" width={720} height={900} /><span>{site.title}</span></div>
          {site.items.map((item) => (
            <div className="smp-app-row" key={item.name}>
              {item.image ? <img src={photo(item.image)} alt="" width={400} height={350} decoding="async" /> : <span className="smp-tile"><Glyph name={item.icon ?? "star"} /></span>}
              <span>{item.name}{item.price && <b>{item.price}</b>}</span>
              <i><Glyph name={item.price ? "plus" : "check"} /></i>
            </div>
          ))}
          <div className="smp-app-tabs"><Glyph name="home" /><Glyph name="search" /><Glyph name={site.kind === "school" ? "calendar" : "bag"} /><Glyph name="user" /></div>
        </div>
        <Pay site={site} words={words} on={on} />
      </div>
    </div>
  );
}

/** Paying through SSLCOMMERZ: the ways to pay, then a note that the money has arrived. */
function Pay({ site, words, on }: Pick<SampleProps, "site" | "words" | "on">) {
  const paying = flag(on("sslcommerz"));
  return (
    <>
      <div className="smp-sheet" data-on={paying}>
        <p><span>{site.pay.what}</span><b>{site.pay.amount}</b></p>
        {[words.bkash, words.nagad, words.card].map((way, i) => <span className="smp-way" key={way} data-picked={flag(i === 0)}><i />{way}</span>)}
        <span className="smp-btn">{words.pay}</span>
        <small>SSLCOMMERZ</small>
      </div>
      <div className="smp-paid" data-on={paying}><i><Glyph name="check" /></i><span>{words.paid}<b>{site.pay.amount}</b></span></div>
    </>
  );
}

/** How the business looks when someone searches for its name: an ad, its page, or both. */
export function SampleSearch({ site, name, words, on }: SampleProps) {
  return (
    <div className="smp-search" data-on={flag(on("seo") || on("google-ads"))}>
      <p className="smp-query"><Glyph name="search" /><span>{name}</span></p>
      <div className="smp-hit" data-on={flag(on("google-ads"))}><div><p><b>{words.ad}</b>{ADDRESS}</p><strong>{site.title}</strong></div></div>
      <div className="smp-hit" data-on={flag(on("seo"))}><div><p>{ADDRESS}</p><strong>{name}</strong><span>{site.search}</span></div></div>
    </div>
  );
}

/** A post advertised on Facebook or Instagram. */
export function SampleAd({ site, name, words, on }: SampleProps) {
  return (
    <div className="smp-card smp-ad" data-on={flag(on("meta-ads"))}>
      <p><i className="smp-face">{initial(name)}</i><span><b>{name}</b>{words.ad}</span></p>
      <img key={site.kind} src={photo(site.kind)} alt="" width={720} height={900} />
      <p className="smp-ad-foot"><span>{site.title}</span><em>{site.button}</em></p>
    </div>
  );
}

/** What the owner sees: today's orders, bookings or applications. */
export function SampleList({ site, on }: Pick<SampleProps, "site" | "on">) {
  return (
    <div className="smp-card smp-list" data-on={flag(on("web-apps"))}>
      <p>{site.list.title}</p>
      {site.list.rows.map(([what, state], i) => <div key={what}><span>{what}</span><em data-new={flag(i === 0)}>{state}</em></div>)}
    </div>
  );
}

const DAYS = [38, 52, 46, 64, 58, 82, 74];

/** Visitors through the week (an example, so no numbers). */
export function SampleChart({ words, on }: Pick<SampleProps, "words" | "on">) {
  return (
    <div className="smp-card smp-chart" data-on={flag(on("analytics"))}>
      <p>{words.visitors}</p>
      <div>{DAYS.map((height, i) => <i key={i} style={{ height: `${height}%` }} />)}</div>
    </div>
  );
}

/** Colours and lettering picked for the business. */
export function SamplePalette({ site, on }: Pick<SampleProps, "site" | "on">) {
  return (
    <div className="smp-card smp-palette" data-kind={site.kind} data-on={flag(on("web-design"))}>
      <span><i /><i /><i /><i /></span>
      <b>অ Aa</b>
    </div>
  );
}
