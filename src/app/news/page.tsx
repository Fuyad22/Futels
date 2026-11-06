import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { NEWS, formatNewsDate } from "@/lib/news";
import { pageMetadata } from "@/lib/seo";
import "../marketing.css";

const base = pageMetadata({
  path: "/news",
  title: "News",
  description:
    "News from Futels Technology: product launches and updates for Futels AI, Futels Education and Futels Agriculture.",
});

// The feed link lets browsers and feed readers find /news/feed.xml from this page.
export const metadata = {
  ...base,
  alternates: { ...base.alternates, types: { "application/rss+xml": [{ url: "/news/feed.xml", title: "Futels News" }] } },
};

export default function NewsPage() {
  return (
    <div className="futels-marketing">
      <SiteNav />
      <main id="top" className="band band-light legal-sec">
        <div className="wrap">
          <header className="work-head">
            <p className="eyebrow">News</p>
            <h1 className="legal-title">What&rsquo;s new at Futels.</h1>
            <p className="legal-intro">Launches, updates and plans from Futels Technology, newest first.</p>
            <p className="news-subscribe">
              <a href="/news/feed.xml">Subscribe with RSS</a>
              <span>Paste this link into a feed reader such as Feedly to get new posts.</span>
            </p>
          </header>

          <ol className="news-list">
            {NEWS.map((post) => (
              <li key={post.slug} className="news-item">
                <p className="news-meta">
                  <time dateTime={post.date}>{formatNewsDate(post.date)}</time>
                  <span aria-hidden="true">·</span>
                  <span>{post.topic}</span>
                </p>
                <h2 className="news-title">
                  <Link href={`/news/${post.slug}`}>{post.title}</Link>
                </h2>
                <p className="news-summary">{post.summary}</p>
              </li>
            ))}
          </ol>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
