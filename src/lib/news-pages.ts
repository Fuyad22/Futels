import "server-only";
import type { Metadata } from "next";
import { connection } from "next/server";
import type { Lang } from "./i18n-paths";
import { localizeNews, type NewsView } from "./news";
import { publishedNews, publishedNewsPost } from "./news-store";
import { pageMetadata } from "./seo";

// What the news pages (app/news, app/en/news) need. They are made on each visit (connection()), not at build
// time, so a post saved in the admin dashboard shows straight away; the posts themselves come from a cache
// (lib/news-store.ts), so a visit doesn't wait on the database.

export async function newsList(lang: Lang): Promise<NewsView[]> {
  await connection();
  return (await publishedNews()).map((post) => localizeNews(post, lang));
}

export async function newsPost(slug: string, lang: Lang): Promise<NewsView | null> {
  await connection();
  const post = await publishedNewsPost(slug);
  return post ? localizeNews(post, lang) : null;
}

export async function newsPostMetadata(slug: string, lang: Lang): Promise<Metadata> {
  const post = await newsPost(slug, lang);
  if (!post) return {};
  const base = pageMetadata({ path: `/news/${post.slug}`, title: post.title, description: post.summary, ...(lang === "bn" ? { lang } : {}) });
  // A post with its own picture is shared (and indexed) with that picture, not the general Futels card.
  const images = post.image ? [{ url: post.image.src, width: post.image.width, height: post.image.height, alt: post.image.alt }] : undefined;
  return {
    ...base,
    openGraph: { ...base.openGraph, type: "article", publishedTime: post.date, ...(images ? { images } : {}) },
    ...(images ? { twitter: { ...base.twitter, card: "summary", images } } : {}),
  };
}
