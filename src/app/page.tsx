import { HomePage } from "@/components/pages/home";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ path: "/", lang: "bn" });

export default function Page() {
  return <HomePage lang="bn" />;
}
