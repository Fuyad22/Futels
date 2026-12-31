import { Link } from "@/components/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { href, type Lang } from "@/lib/i18n";
import "@/app/marketing.css";
import "@/app/marketing-news.css";

const TEXT = {
  en: {
    confirmed: ["You’re subscribed", "Thank you. We’ll email you when Futels publishes news. Every email has an unsubscribe link."],
    unsubscribed: ["You’re unsubscribed", "You won’t get any more news emails from Futels. You can subscribe again any time on the news page."],
    invalid: ["This link isn’t valid", "The link may be old or already used. You can subscribe again on the news page."],
    back: "Go to the news",
  },
  bn: {
    confirmed: ["আপনি সাবস্ক্রাইব করেছেন", "ধন্যবাদ। Futels খবর প্রকাশ করলে আমরা ইমেইল করব। প্রতিটি ইমেইলে আনসাবস্ক্রাইব লিংক থাকবে।"],
    unsubscribed: ["আপনি আনসাবস্ক্রাইব করেছেন", "Futels থেকে আর কোনো নিউজ ইমেইল পাবেন না। যেকোনো সময় খবরের পাতা থেকে আবার সাবস্ক্রাইব করতে পারবেন।"],
    invalid: ["লিংকটি কাজ করছে না", "লিংকটি পুরনো বা আগেই ব্যবহার হয়ে থাকতে পারে। খবরের পাতা থেকে আবার সাবস্ক্রাইব করতে পারবেন।"],
    back: "খবরের পাতায় যান",
  },
};

/** The page people land on after the confirm or unsubscribe link in an email. */
export function NewsSubscribedPage({ lang, status }: { lang: Lang; status?: string }) {
  const text = TEXT[lang];
  const [title, body] = status === "confirmed" ? text.confirmed : status === "unsubscribed" ? text.unsubscribed : text.invalid;
  return (
    <div className="futels-marketing" lang={lang}>
      <SiteNav lang={lang} />
      <main id="top" className="band band-light legal-sec">
        <div className="wrap">
          <header className="work-head">
            <h1 className="legal-title">{title}</h1>
            <p className="legal-intro">{body}</p>
            <p className="news-cta">
              <Link className="pill pill-dark" href={href(lang, "/news")}>{text.back}</Link>
            </p>
          </header>
        </div>
      </main>
      <SiteFooter lang={lang} product="News" />
    </div>
  );
}
