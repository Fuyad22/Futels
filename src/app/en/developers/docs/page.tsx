import { DeveloperDocsPage } from "@/components/pages/developer-docs";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/developers/docs",
  title: "Futels API documentation",
  description: "The full Futels API reference: authentication, limits, errors, every endpoint's parameters and samples in cURL, JavaScript and Python. AI connector, weather box and plugins.",
});

export default function Page() {
  return <DeveloperDocsPage lang="en" />;
}
