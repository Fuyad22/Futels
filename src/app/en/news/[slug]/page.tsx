import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NewsPostPage } from "@/components/pages/news";
import { newsPost, newsPostMetadata } from "@/lib/news-pages";

// Made on each visit from the posts written in the admin dashboard (see lib/news-pages.ts).
export async function generateMetadata({ params }: PageProps<"/en/news/[slug]">): Promise<Metadata> {
  return newsPostMetadata((await params).slug, "en");
}

export default async function Page({ params }: PageProps<"/en/news/[slug]">) {
  const post = await newsPost((await params).slug, "en");
  if (!post) notFound();
  return <NewsPostPage post={post} lang="en" />;
}
