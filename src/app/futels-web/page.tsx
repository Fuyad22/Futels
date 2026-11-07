import { FutelsWebPage } from "@/components/pages/futels-web";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/futels-web",
  title: "Futels Web",
  description:
    "Website services from Futels for the site you already have: responsive design, faster loading, SEO and visitor analytics.",
});

export default function Page() {
  return <FutelsWebPage lang="en" />;
}
