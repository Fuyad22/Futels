import { WorkPage } from "@/components/pages/work";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/work",
  title: "Our work: websites, apps and AI projects",
  description:
    "Apps, websites and machine-learning projects built by Futels' founder: a campus app, a live bus tracker, NLP tools and more.",
});

export default function Page() {
  return <WorkPage lang="en" />;
}
