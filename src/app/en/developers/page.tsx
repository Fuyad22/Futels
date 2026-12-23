import { DevelopersPage } from "@/components/pages/developers";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/developers",
  title: "Futels API and plugins: Bangladesh weather, scam check, website security",
  description:
    "One API key for the weather in every union of Bangladesh, air quality in all 64 districts, SMS and link scam checks, website security checks, books and research, and food prices. AI assistant connector, WordPress and Chrome plugins.",
});

export default function Page() {
  return <DevelopersPage lang="en" />;
}
