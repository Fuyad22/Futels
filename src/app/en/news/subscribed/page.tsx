import type { Metadata } from "next";
import { NewsSubscribedPage } from "@/components/pages/news-subscribed";

// A result page for email links: not for search results.
export const metadata: Metadata = { title: "News subscription", robots: { index: false, follow: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  return <NewsSubscribedPage lang="en" status={status} />;
}
