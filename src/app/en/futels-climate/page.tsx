import { FutelsClimatePage } from "@/components/pages/futels-climate";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/futels-climate",
  title: "Bangladesh weather, at a glance",
  description:
    "Futels Climate: today’s heat, tonight’s cold, rain and wind for all 64 districts of Bangladesh on one map, with a 7-day forecast for each district. Updated about every 30 minutes, free.",
});

export default function Page() {
  return <FutelsClimatePage lang="en" />;
}
