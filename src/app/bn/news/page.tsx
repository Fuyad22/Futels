import { NewsListPage } from "@/components/pages/news";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/news",
  title: "খবর",
  description:
    "Futels Technology-এর খবর: Futels AI, Futels Education ও Futels Agriculture-এর নতুন পণ্য ও হালনাগাদ।",
  lang: "bn",
});

export default function Page() {
  return <NewsListPage lang="bn" />;
}
