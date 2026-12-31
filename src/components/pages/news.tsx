import { Link } from "@/components/link";
import { PageArt } from "@/components/page-art";
import { NewsSignup } from "@/components/news-signup";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { FOUNDER } from "@/lib/founder";
import { formatDate, href, translator, type Lang } from "@/lib/i18n";
import { later } from "@/lib/later";
import type { NewsView } from "@/lib/news";
import { siteUrl } from "@/lib/site-url";
import "@/app/marketing.css";
import "@/app/marketing-news.css";

/** The icon beside a post: its product's own icon, or the Futels logo for company news. */
const TOPIC_ICON: Record<string, string> = {
  "Futels AI": "/icons/products/futels-ai.svg",
  "Futels Education": "/icons/products/futels-education.svg",
  "Futels Agriculture": "/icons/products/futels-agriculture.svg",
  "Futels Climate": "/icons/products/futels-climate.svg",
  "Futels Shield": "/icons/products/futels-shield.svg",
  "Futels Security": "/icons/products/futels-security.svg",
  "Futels Finance": "/icons/products/futels-finance.svg",
};

/** A post's button: a page on this site (in the page's language) or another site. */
function linkHref(target: string, lang: Lang) {
  return target.startsWith("/") ? href(lang, target) : target;
}

/** The news list, in Bangla (/news) or English (/en/news). The posts arrive already in the page's language
 * (lib/news.ts localizeNews: a post without Bangla shows in English). */
export function NewsListPage({ lang, posts }: { lang: Lang; posts: NewsView[] }) {
  const t = translator(lang);
  return (
    <div className="futels-marketing" lang={lang}>
      <SiteNav lang={lang} />
      <main id="top" className="band band-light legal-sec">
        <div className="wrap">
          <header className="work-head">
            <PageArt icon="news" color="#5c7c6e" />
            <p className="eyebrow">{t("News")}</p>
            <h1 className="legal-title">{t("What’s new at Futels.")}</h1>
            <p className="legal-intro">{t("Launches, updates and plans from Futels Technology, newest first.")}</p>
          </header>

          <div className="news-layout">
          <aside className="news-side"><NewsSignup lang={lang} /></aside>
          <ol className="news-list">
            {posts.map((post, i) => (
              <li key={post.slug} className="news-item" {...(i > 4 ? later(160, 130) : {})}>
                {/* eslint-disable-next-line @next/next/no-img-element -- a small static icon */}
                <img
                  className={post.image ? "news-icon news-photo" : "news-icon"}
                  src={post.image?.src ?? TOPIC_ICON[post.topic] ?? "/icons/futels-192.png"}
                  alt={post.image?.alt ?? ""}
                  width={post.image?.width ?? 52}
                  height={post.image?.height ?? 52}
                  loading="lazy"
                />
                <div>
                <p className="news-meta">
                  <time dateTime={post.date}>{formatDate(post.date, lang)}</time>
                  <span aria-hidden="true">·</span>
                  <span>{t(post.topic)}</span>
                </p>
                <h2 className="news-title">
                  {/* card-link covers the whole row, so a click anywhere on the post opens it */}
                  <Link className="card-link" href={href(lang, `/news/${post.slug}`)}>{post.title}</Link>
                </h2>
                <p className="news-summary">{post.summary}</p>
                </div>
              </li>
            ))}
          </ol>
          </div>
        </div>
      </main>
      <SiteFooter lang={lang} product="News" />
    </div>
  );
}

function articleJsonLd(post: NewsView, lang: Lang) {
  const url = siteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: post.title,
    description: post.summary,
    inLanguage: lang,
    datePublished: post.date,
    dateModified: post.date,
    mainEntityOfPage: `${url}${href(lang, `/news/${post.slug}`)}`,
    image: [`${url}${post.image?.src ?? "/opengraph-image.png"}`],
    author: { "@type": "Person", "@id": `${url}/founder#person`, name: FOUNDER.name, url: `${url}/founder` },
    publisher: { "@type": "Organization", "@id": `${url}/#organization`, name: "Futels", logo: { "@type": "ImageObject", url: `${url}/icons/futels-512.png` } },
  };
}

/** One news post, in Bangla (/news/…) or English (/en/news/…). */
export function NewsPostPage({ post, lang }: { post: NewsView; lang: Lang }) {
  const t = translator(lang);
  return (
    <div className="futels-marketing" lang={lang}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd(post, lang)).replace(/</g, "\\u003c") }}
      />
      <SiteNav lang={lang} />
      <main id="top" className="band band-light legal-sec">
        <article className="wrap news-article">
          <p className="news-back">
            <Link href={href(lang, "/news")}>← {t("All news")}</Link>
          </p>
          <p className="news-meta">
            <time dateTime={post.date}>{formatDate(post.date, lang)}</time>
            <span aria-hidden="true">·</span>
            <span>{t(post.topic)}</span>
          </p>
          <h1 className="legal-title">{post.title}</h1>
          {post.image && (
            <figure className="news-figure">
              {/* eslint-disable-next-line @next/next/no-img-element -- one static photo, already sized */}
              <img src={post.image.src} alt={post.image.alt} width={post.image.width} height={post.image.height} />
              <figcaption>{post.image.alt}</figcaption>
            </figure>
          )}
          <div className="legal-body news-body">
            {post.body.map((paragraph, i) => (
              <p key={i}>{paragraph}</p>
            ))}
          </div>
          {post.link && (
            <p className="news-cta">
              <a
                className="pill pill-dark"
                href={linkHref(post.link.href, lang)}
                {...(post.link.href.startsWith("/") ? {} : { rel: "noopener noreferrer", target: "_blank" })}
              >
                {post.link.label}
              </a>
            </p>
          )}
          <p className="news-byline">
            {t("By")} <Link href={href(lang, "/founder")}>{t(FOUNDER.name)}</Link>, {t(FOUNDER.role)}, {FOUNDER.company}
          </p>
          <NewsSignup lang={lang} />
        </article>
      </main>
      <SiteFooter lang={lang} product="News" />
    </div>
  );
}
