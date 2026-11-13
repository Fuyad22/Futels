import { FutelsShieldPage } from "@/components/pages/futels-shield";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/futels-shield",
  title: "Futels Shield: প্রতারণা থেকে ফোন বাঁচান",
  description:
    "Futels Shield বাংলায় বলে দেয় কোন মেসেজ বা লিংক প্রতারণা হতে পারে, আর আপনার ব্লক করা নম্বরের কল আটকে দেয়। অ্যান্ড্রয়েডের জন্য বিনামূল্যে, আর কিছুই ফোনের বাইরে যায় না।",
  lang: "bn",
});

export default function Page() {
  return <FutelsShieldPage lang="bn" />;
}
