import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { NEWS, formatNewsDate } from "@/lib/news";
import { pageMetadata } from "@/lib/seo";
import "../marketing.css";

export const metadata = pageMetadata({
  path: "/news",
  title: "News",
  description:
    "News from Futels Technology: product launches and updates for Futels AI, Futels Education and Futels Agriculture.",
});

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
