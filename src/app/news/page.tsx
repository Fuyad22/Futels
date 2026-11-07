import { NewsListPage } from "@/components/pages/news";
import { pageMetadata } from "@/lib/seo";

const base = pageMetadata({
  path: "/news",
  title: "News",
  description:
    "News from Futels Technology: product launches and updates for Futels AI, Futels Education and Futels Agriculture.",
});

// The feed link lets browsers and feed readers find /news/feed.xml from this page.
export const metadata = {
  ...base,
  alternates: { ...base.alternates, types: { "application/rss+xml": [{ url: "/news/feed.xml", title: "Futels News" }] } },
};

export default function Page() {
  return <NewsListPage lang="en" />;
}
