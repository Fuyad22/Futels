import { FutelsWebPage } from "@/components/pages/futels-web";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/futels-web",
  title: "Futels Web",
  description:
    "Futels Web: website and app development, web design and UI/UX, SEO, Meta and Google ads, SSLCOMMERZ payments, speed and cyber security for businesses in Bangladesh.",
});

export default function Page() {
  return <FutelsWebPage lang="en" />;
}
