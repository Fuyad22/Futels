import { FounderPage } from "@/components/pages/founder";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/founder",
  title: "Fuyad Hassan, Founder & CEO",
  description:
    "Fuyad Hassan is the founder and CEO of Futels Technology, a software company in Bangladesh. A full-stack and machine-learning developer who builds every Futels product.",
});

export default function Page() {
  return <FounderPage lang="en" />;
}
