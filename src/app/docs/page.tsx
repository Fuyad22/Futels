import { DocsIndexPage } from "@/components/pages/docs";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/docs",
  title: "Futels গাইড: প্রতিটি অ্যাপ আর সেবা ব্যবহারের নিয়ম",
  description:
    "Futels-এর প্রতিটি অ্যাপ আর সেবা কীভাবে ব্যবহার করবেন, ধাপে ধাপে, বাংলায়: Futels Shield, ফসলবন্ধু, Futels Climate, Futels AI, Futels Education, Futels Security আর আমাদের সেবাগুলো।",
  lang: "bn",
});

export default function Page() {
  return <DocsIndexPage lang="bn" />;
}
