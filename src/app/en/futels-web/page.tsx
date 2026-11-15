import { FutelsWebPage } from "@/components/pages/futels-web";
import { pageMetadata } from "@/lib/seo";

// The speed check (a server action on this page) waits for Google's test, up to about a minute.
export const maxDuration = 60;

export const metadata = pageMetadata({
  path: "/futels-web",
  title: "Futels Web: websites and apps for your business",
  description:
    "Futels Web: website and app development, web design and UI/UX, SEO, Meta and Google ads, SSLCOMMERZ payments, speed and cyber security for businesses in Bangladesh.",
});

export default function Page() {
  return <FutelsWebPage lang="en" />;
}
