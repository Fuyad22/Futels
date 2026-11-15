import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NewsPostPage } from "@/components/pages/news";
import { NEWS, getNewsPost } from "@/lib/news";
import { pageMetadata } from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return NEWS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: PageProps<"/en/news/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = getNewsPost(slug);
  if (!post) return {};
  const base = pageMetadata({ path: `/news/${post.slug}`, title: post.title, description: post.summary });
  return { ...base, openGraph: { ...base.openGraph, type: "article", publishedTime: post.date } };
}

export default async function Page({ params }: PageProps<"/en/news/[slug]">) {
  const { slug } = await params;
  const post = getNewsPost(slug);
  if (!post) notFound();
  return <NewsPostPage post={post} lang="en" />;
}
