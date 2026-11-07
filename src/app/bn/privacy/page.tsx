import { PrivacyPage } from "@/components/pages/privacy";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/privacy",
  title: "গোপনীয়তা নীতি",
  description:
    "Futels কী তথ্য নেয়, কেন, কারা তা প্রক্রিয়া করে, কতদিন রাখি, আর কপি বা মুছে ফেলার অনুরোধ কীভাবে করবেন।",
  lang: "bn",
});

export default function Page() {
  return <PrivacyPage lang="bn" />;
}
