import { NewsListPage } from "@/components/pages/news";
import { pageMetadata } from "@/lib/seo";

const base = pageMetadata({
  path: "/news",
  title: "খবর",
  description:
    "Futels Technology-এর খবর: Futels AI, Futels Education ও Futels Agriculture-এর নতুন পণ্য ও হালনাগাদ।",
  lang: "bn",
});

// The feed link lets browsers and feed readers find /news/feed.xml from this page.
export const metadata = {
  ...base,
  alternates: { ...base.alternates, types: { "application/rss+xml": [{ url: "/news/feed.xml", title: "Futels News" }] } },
};

export default function Page() {
  return <NewsListPage lang="bn" />;
}
