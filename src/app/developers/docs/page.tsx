import { DeveloperDocsPage } from "@/components/pages/developer-docs";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/developers/docs",
  title: "Futels API ডকুমেন্টেশন",
  description: "Futels API-র পুরো রেফারেন্স: অথেন্টিকেশন, সীমা, ভুলের উত্তর, প্রতিটা ঠিকানার প্যারামিটার আর cURL, JavaScript ও Python-এ নমুনা। AI কানেক্টর, আবহাওয়ার বক্স আর প্লাগইন।",
  lang: "bn",
});

export default function Page() {
  return <DeveloperDocsPage lang="bn" />;
}
