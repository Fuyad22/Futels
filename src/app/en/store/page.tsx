import { StorePage } from "@/components/pages/store";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/store",
  title: "Futels Store: free and paid apps",
  description:
    "Download Futels apps and open our tools: a scam-protection app, a farmer app, AI helpers, school software and a free website security check. Free ones cost nothing; paid ones show their price first.",
});

export default function Page() {
  return <StorePage lang="en" />;
}
