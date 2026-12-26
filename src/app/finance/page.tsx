import { FinancePage } from "@/components/pages/finance";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/finance",
  title: "Futels Finance: লাভ, লোনের কিস্তি আর টাকার পরিকল্পনা",
  description: "১০০ টাকা বেচলে আপনার কত থাকে, দেখুন। লাভ, লোনের কিস্তি আর সঞ্চয়ের ফ্রি হিসাব, সাথে ছোট ব্যবসার টাকার পরিকল্পনা, দাম ঠিক করা আর ব্যাংক লোনের কাগজে সাহায্য।",
  lang: "bn",
});

export default function Page() {
  return <FinancePage lang="bn" />;
}
