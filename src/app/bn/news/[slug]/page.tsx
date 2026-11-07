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

export async function generateMetadata({ params }: PageProps<"/bn/news/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = getNewsPost(slug);
  if (!post) return {};
  const t = translator("bn");
  const base = pageMetadata({ path: `/news/${post.slug}`, title: t(post.title), description: t(post.summary), lang: "bn" });
  return { ...base, openGraph: { ...base.openGraph, type: "article", publishedTime: post.date } };
}

export default async function Page({ params }: PageProps<"/bn/news/[slug]">) {
  const { slug } = await params;
  const post = getNewsPost(slug);
  if (!post) notFound();
  return <NewsPostPage post={post} lang="bn" />;
}
