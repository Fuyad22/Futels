import { FutelsClimatePage } from "@/components/pages/futels-climate";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/futels-climate",
  title: "সারা দেশের আবহাওয়া আর জলবায়ু, এক নজরে",
  description:
    "Futels Climate: বাংলাদেশের প্রতিটি ইউনিয়নের এখনকার আবহাওয়া আর ৭ দিনের পূর্বাভাস, নিজে থেকেই আপডেট হয়। সাথে ৬৪ জেলার গরম, শীত, বৃষ্টি, বাতাস আর সতর্কতা এক ম্যাপে, আর ১৯৮১ থেকে প্রতিটি জেলার জলবায়ু। ফ্রি।",
  lang: "bn",
});

export default function Page() {
  return <FutelsClimatePage lang="bn" />;
}
