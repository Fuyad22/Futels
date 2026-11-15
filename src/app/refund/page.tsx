import { RefundPage } from "@/components/pages/refund";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/refund",
  title: "টাকা ফেরত ও বাতিলের নিয়ম",
  description: "কখন Futels টাকা ফেরত দেয়, মাসিক প্ল্যান বা প্রজেক্ট কীভাবে বাতিল করবেন, আর টাকা ফেরত পেতে কতদিন লাগে।",
  lang: "bn",
});

export default function Page() {
  return <RefundPage lang="bn" />;
}
