import { FutelsShieldPrivacyPage } from "@/components/pages/futels-shield-privacy";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/futels-shield/privacy",
  title: "Futels Shield-এর গোপনীয়তা নীতি",
  description: "Futels Shield অ্যাপ কী কী নিয়ে কাজ করে: আপনার মেসেজ, লিংক আর ফোন নম্বর ফোনেই থাকে, আর অ্যাপ ইন্টারনেট ব্যবহার করতে পারে না।",
  lang: "bn",
});

export default function Page() {
  return <FutelsShieldPrivacyPage lang="bn" />;
}
