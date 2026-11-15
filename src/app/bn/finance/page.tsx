import { FinancePage } from "@/components/pages/finance";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/finance",
  title: "Futels Finance: বাজেট, হিসাব আর টাকার টুল",
  description: "Futels Finance: ছোট ব্যবসার বাজেট, ক্যাশ ফ্লো পরিকল্পনা, দাম ঠিক করা আর হিসাব রাখার ব্যবস্থা, সাথে টাকার হিসাবের সফটওয়্যার।",
  lang: "bn",
});

export default function Page() {
  return <FinancePage lang="bn" />;
}
