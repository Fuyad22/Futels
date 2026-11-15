import { PrivacyPage } from "@/components/pages/privacy";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/privacy",
  title: "Privacy policy",
  description:
    "What Futels collects, why, who processes it, how long we keep it, and how to ask for a copy or deletion.",
});

export default function Page() {
  return <PrivacyPage lang="en" />;
}
