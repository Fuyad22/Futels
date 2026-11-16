import { FutelsDeveloperPage } from "@/components/pages/futels-developer";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/futels-developer",
  title: "Futels Developer: custom software for your business",
  description:
    "Futels Developer builds software made for the way you work: billing, stock, staff, reports or your own AI tool. We tell you the cost and the time before we start.",
});

export default function Page() {
  return <FutelsDeveloperPage lang="en" />;
}
