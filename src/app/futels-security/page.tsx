import { FutelsSecurityPage } from "@/components/pages/futels-security";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/futels-security",
  title: "ফ্রি ওয়েবসাইট নিরাপত্তা চেক",
  description:
    "Futels Security: আপনার ওয়েবসাইটের HTTPS, সার্টিফিকেট, নিরাপত্তা সেটিং, কুকি আর ইমেইল সুরক্ষা (SPF, DMARC) মাত্র দশ সেকেন্ডে বিনামূল্যে দেখে নিন। যা পাওয়া যাবে, আমরা ঠিক করে দিতে পারি।",
  lang: "bn",
});

export default function Page() {
  return <FutelsSecurityPage lang="bn" />;
}
