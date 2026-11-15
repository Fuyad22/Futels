import { WorkPage } from "@/components/pages/work";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/work",
  title: "আমাদের কাজ: ওয়েবসাইট, অ্যাপ আর এআই প্রজেক্ট",
  description:
    "Futels-এর প্রতিষ্ঠাতার তৈরি অ্যাপ, ওয়েবসাইট ও মেশিন লার্নিং প্রজেক্ট: একটি ক্যাম্পাস অ্যাপ, লাইভ বাস ট্র্যাকার, ভাষা-প্রক্রিয়াকরণ টুল ও আরও।",
  lang: "bn",
});

export default function Page() {
  return <WorkPage lang="bn" />;
}
