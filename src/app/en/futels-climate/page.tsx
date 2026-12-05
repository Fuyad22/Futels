import { FutelsClimatePage } from "@/components/pages/futels-climate";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/futels-climate",
  title: "Bangladesh weather and climate, at a glance",
  description:
    "Futels Climate: today’s heat, tonight’s cold, rain and wind for all 64 districts of Bangladesh on one map, with each district’s 7-day forecast and its climate: 1991–2020 monthly normals and how much it has warmed since 1981. Free.",
});

export default function Page() {
  return <FutelsClimatePage lang="en" />;
}
