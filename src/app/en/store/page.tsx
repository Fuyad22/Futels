import { StorePage } from "@/components/pages/store";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/store",
  title: "Futels Store: free and paid apps",
  description:
    "Every Futels app in one place: scam protection, weather, a farmer app, AI helpers, school software, a library and a website security check. Most are free, and a paid one shows its price first.",
});

export default function Page() {
  return <StorePage lang="en" />;
}
