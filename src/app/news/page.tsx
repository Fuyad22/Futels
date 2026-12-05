import { NewsListPage } from "@/components/pages/news";
import { newsList } from "@/lib/news-pages";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/news",
  title: "Futels-এর খবর আর পণ্যের হালনাগাদ",
  description:
    "Futels Technology-এর খবর: Futels AI, Futels Education ও Futels Agriculture-এর নতুন পণ্য ও হালনাগাদ।",
  lang: "bn",
});

export default async function Page() {
  return <NewsListPage lang="bn" posts={await newsList("bn")} />;
}
