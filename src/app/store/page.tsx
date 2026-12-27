import { StorePage } from "@/components/pages/store";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/store",
  title: "Futels স্টোর: ফ্রি আর পেইড অ্যাপ",
  description:
    "Futels-এর সব অ্যাপ এক জায়গায়: প্রতারণা থেকে বাঁচার অ্যাপ, আবহাওয়া, কৃষকের অ্যাপ, AI সহকারী, স্কুলের সফটওয়্যার, বইয়ের লাইব্রেরি আর ওয়েবসাইটের নিরাপত্তা পরীক্ষা। বেশির ভাগই ফ্রি, টাকা লাগলে দাম আগেই লেখা থাকে।",
  lang: "bn",
});

export default function Page() {
  return <StorePage lang="bn" />;
}
