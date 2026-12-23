import { FutelsClimatePage } from "@/components/pages/futels-climate";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/futels-climate",
  title: "Bangladesh weather and climate, at a glance",
  description:
    "Futels Climate: the weather right now and the 7-day forecast for every union of Bangladesh, updating by itself. All 64 districts’ heat, cold, rain, wind and warnings on one map, and each district’s climate since 1981. Free.",
});

export default function Page() {
  return <FutelsClimatePage lang="en" />;
}
