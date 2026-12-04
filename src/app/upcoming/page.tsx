import { UpcomingPage } from "@/components/pages/upcoming";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/upcoming",
  title: "যে অ্যাপগুলো আসছে",
  description:
    "Futels-এর যে অ্যাপগুলো আসছে আর কবে আসতে পারে: Futels Vault, Futels CMS, দোকানের জন্য Futels Shop, ক্লিনিকের জন্য Futels Clinic আর আরও কিছু। তারিখগুলো আনুমানিক।",
  lang: "bn",
});

export default function Page() {
  return <UpcomingPage lang="bn" />;
}
