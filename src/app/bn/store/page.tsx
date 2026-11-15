import { StorePage } from "@/components/pages/store";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/store",
  title: "Futels স্টোর: ফ্রি আর পেইড অ্যাপ",
  description:
    "Futels-এর অ্যাপ নামান আর টুল ব্যবহার করুন: প্রতারণা থেকে বাঁচার অ্যাপ, কৃষকের অ্যাপ, AI সহকারী, স্কুলের সফটওয়্যার আর বিনামূল্যে ওয়েবসাইট নিরাপত্তা পরীক্ষা। ফ্রি অ্যাপে টাকা লাগে না, টাকার অ্যাপের দাম আগেই দেখানো থাকে।",
  lang: "bn",
});

export default function Page() {
  return <StorePage lang="bn" />;
}
