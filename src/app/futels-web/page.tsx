import { FutelsWebPage } from "@/components/pages/futels-web";
import { pageMetadata } from "@/lib/seo";

// The speed check (a server action on this page) waits for Google's test, up to about a minute.
export const maxDuration = 60;

export const metadata = pageMetadata({
  path: "/futels-web",
  title: "Futels Web: আপনার ব্যবসার ওয়েবসাইট আর অ্যাপ",
  description:
    "Futels Web: ওয়েবসাইট আর অ্যাপ তৈরি, ওয়েব ডিজাইন ও UI/UX, SEO, Meta আর Google বিজ্ঞাপন, SSLCOMMERZ পেমেন্ট, গতি আর সাইবার নিরাপত্তা।",
  lang: "bn",
});

export default function Page() {
  return <FutelsWebPage lang="bn" />;
}
