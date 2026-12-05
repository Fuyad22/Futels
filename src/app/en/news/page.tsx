import { NewsListPage } from "@/components/pages/news";
import { newsList } from "@/lib/news-pages";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/news",
  title: "Futels news and product updates",
  description:
    "News from Futels Technology: product launches and updates for Futels AI, Futels Education and Futels Agriculture.",
});

export default async function Page() {
  return <NewsListPage lang="en" posts={await newsList("en")} />;
}
