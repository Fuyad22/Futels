import { FounderPage } from "@/components/pages/founder";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/founder",
  title: "ফুয়াদ হাসান, প্রতিষ্ঠাতা ও সিইও",
  description:
    "ফুয়াদ হাসান বাংলাদেশের সফটওয়্যার কোম্পানি Futels Technology-এর প্রতিষ্ঠাতা ও সিইও। ফুল-স্ট্যাক ও মেশিন লার্নিং ডেভেলপার, যিনি Futels-এর প্রতিটি পণ্য তৈরি করেন।",
  lang: "bn",
});

export default function Page() {
  return <FounderPage lang="bn" />;
}
