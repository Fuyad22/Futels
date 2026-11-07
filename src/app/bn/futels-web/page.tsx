import { FutelsWebPage } from "@/components/pages/futels-web";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/futels-web",
  title: "Futels Web",
  description:
    "আপনার বর্তমান ওয়েবসাইটের জন্য Futels-এর সেবা: সব স্ক্রিনে ঠিকমতো দেখানো, দ্রুত লোড, গুগলে খুঁজে পাওয়া (SEO) আর ভিজিটরের হিসাব।",
  lang: "bn",
});

export default function Page() {
  return <FutelsWebPage lang="bn" />;
}
