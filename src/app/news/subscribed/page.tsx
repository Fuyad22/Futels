import type { Metadata } from "next";
import { NewsSubscribedPage } from "@/components/pages/news-subscribed";

// A result page for email links: not for search results.
export const metadata: Metadata = { title: "নিউজ সাবস্ক্রিপশন", robots: { index: false, follow: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  return <NewsSubscribedPage lang="bn" status={status} />;
}
