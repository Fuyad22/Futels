import { FutelsClimatePage } from "@/components/pages/futels-climate";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/futels-climate",
  title: "সারা দেশের আবহাওয়া, এক নজরে",
  description:
    "Futels Climate: বাংলাদেশের ৬৪ জেলার আজকের গরম, রাতের শীত, বৃষ্টি আর বাতাস এক ম্যাপে, সাথে প্রতিটি জেলার ৭ দিনের পূর্বাভাস। প্রায় প্রতি ৩০ মিনিটে আপডেট, ফ্রি।",
  lang: "bn",
});

export default function Page() {
  return <FutelsClimatePage lang="bn" />;
}
