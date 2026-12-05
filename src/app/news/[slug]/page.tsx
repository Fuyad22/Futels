import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NewsPostPage } from "@/components/pages/news";
import { newsPost, newsPostMetadata } from "@/lib/news-pages";

// Made on each visit from the posts written in the admin dashboard (see lib/news-pages.ts).
export async function generateMetadata({ params }: PageProps<"/news/[slug]">): Promise<Metadata> {
  return newsPostMetadata((await params).slug, "bn");
}

export default async function Page({ params }: PageProps<"/news/[slug]">) {
  const post = await newsPost((await params).slug, "bn");
  if (!post) notFound();
  return <NewsPostPage post={post} lang="bn" />;
}
