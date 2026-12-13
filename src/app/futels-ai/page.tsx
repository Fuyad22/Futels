import { FutelsAiPage } from "@/components/pages/futels-ai";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/futels-ai",
  title: "Futels AI: বাংলা আর ইংরেজিতে প্রতিদিনের কাজের AI",
  description:
    "চ্যাট, ব্যবসার লেখা, ক্লায়েন্টের কথা থেকে কাজের তালিকা আর পরীক্ষার প্রশ্ন। কোন AI উত্তর দেবে বেছে নিন: পদ্মা, মেঘনা, তিস্তা, অথবা আমাদের নিজের শাপলা।",
  lang: "bn",
});

export default function Page() {
  return <FutelsAiPage lang="bn" />;
}
