import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { FOUNDER } from "@/lib/founder";
import { NEWS, formatNewsDate, getNewsPost } from "@/lib/news";
import { pageMetadata } from "@/lib/seo";
import { siteUrl } from "@/lib/site-url";
import "../../marketing.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return NEWS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: PageProps<"/news/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = getNewsPost(slug);
  if (!post) return {};
  const base = pageMetadata({ path: `/news/${post.slug}`, title: post.title, description: post.summary });
  return { ...base, openGraph: { ...base.openGraph, type: "article", publishedTime: post.date } };
}

function articleJsonLd(post: NonNullable<ReturnType<typeof getNewsPost>>) {
  const url = siteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: post.title,
    description: post.summary,
    datePublished: post.date,
    dateModified: post.date,
    mainEntityOfPage: `${url}/news/${post.slug}`,
    image: [`${url}/opengraph-image.png`],
    author: { "@type": "Person", "@id": `${url}/founder#person`, name: FOUNDER.name, url: `${url}/founder` },
    publisher: { "@type": "Organization", "@id": `${url}/#organization`, name: "Futels", logo: { "@type": "ImageObject", url: `${url}/icons/futels-512.png` } },
  };
}

export default async function NewsPostPage({ params }: PageProps<"/news/[slug]">) {
  const { slug } = await params;
  const post = getNewsPost(slug);
  if (!post) notFound();

  return (
    <div className="futels-marketing">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd(post)).replace(/</g, "\\u003c") }}
      />
      <SiteNav />
      <main id="top" className="band band-light legal-sec">
        <article className="wrap news-article">
          <p className="news-back">
            <Link href="/news">← All news</Link>
          </p>
          <p className="news-meta">
            <time dateTime={post.date}>{formatNewsDate(post.date)}</time>
            <span aria-hidden="true">·</span>
            <span>{post.topic}</span>
          </p>
          <h1 className="legal-title">{post.title}</h1>
          <div className="legal-body news-body">
            {post.body.map((paragraph, i) => (
              <p key={i}>{paragraph}</p>
            ))}
          </div>
          {post.link && (
            <p className="news-cta">
              <a className="pill pill-dark" href={post.link.href}>{post.link.label}</a>
            </p>
          )}
          <p className="news-byline">
            By <Link href="/founder">{FOUNDER.name}</Link>, {FOUNDER.role}, {FOUNDER.company}
          </p>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
