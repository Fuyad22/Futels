import { DevelopersPage } from "@/components/pages/developers";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/developers",
  title: "Futels API ও প্লাগইন: আবহাওয়া, প্রতারণা যাচাই, ওয়েবসাইট নিরাপত্তা",
  description:
    "এক API কী দিয়ে প্রতিটি ইউনিয়নের আবহাওয়া, ৬৪ জেলার বাতাসের মান, এসএমএস/লিংকের প্রতারণা যাচাই, ওয়েবসাইট নিরাপত্তা, বই ও গবেষণা আর বাজারদর। AI অ্যাপের কানেক্টর, WordPress ও Chrome প্লাগইন।",
  lang: "bn",
});

export default function Page() {
  return <DevelopersPage lang="bn" />;
}
