import { TrustPage } from "@/components/pages/trust";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/trust",
  title: "Futels-এ আস্থা ও নিরাপত্তা",
  description:
    "Futels কীভাবে অ্যাকাউন্ট, সেশন ও পেমেন্ট সুরক্ষিত রাখে, কী এখনো বাকি, আর নিরাপত্তা ত্রুটি কীভাবে জানাবেন।",
  lang: "bn",
});

export default function Page() {
  return <TrustPage lang="bn" />;
}
