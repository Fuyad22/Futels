import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NewsPostPage } from "@/components/pages/news";
import { translator } from "@/lib/i18n";
import { NEWS, getNewsPost } from "@/lib/news";
import { pageMetadata } from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return NEWS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: PageProps<"/news/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = getNewsPost(slug);
  if (!post) return {};
  const t = translator("bn");
  const base = pageMetadata({ path: `/news/${post.slug}`, title: t(post.title), description: t(post.summary), lang: "bn" });
  // A post with its own picture is shared (and indexed) with that picture, not the general Futels card.
  const images = post.image ? [{ url: post.image.src, width: post.image.width, height: post.image.height, alt: t(post.image.alt) }] : undefined;
  return {
    ...base,
    openGraph: { ...base.openGraph, type: "article", publishedTime: post.date, ...(images ? { images } : {}) },
    ...(images ? { twitter: { ...base.twitter, card: "summary", images } } : {}),
  };
}

export default async function Page({ params }: PageProps<"/news/[slug]">) {
  const { slug } = await params;
  const post = getNewsPost(slug);
  if (!post) notFound();
  return <NewsPostPage post={post} lang="bn" />;
}
