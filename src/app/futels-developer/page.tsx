import { FutelsDeveloperPage } from "@/components/pages/futels-developer";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/futels-developer",
  title: "Futels Developer: আপনার ব্যবসার জন্য নিজস্ব সফটওয়্যার",
  description:
    "Futels Developer আপনার কাজের ধরন মেনে সফটওয়্যার বানায়: বিল, স্টক, কর্মী, রিপোর্ট বা নিজস্ব AI টুল। কাজ শুরুর আগেই খরচ আর সময় জানিয়ে দিই।",
  lang: "bn",
});

export default function Page() {
  return <FutelsDeveloperPage lang="bn" />;
}
