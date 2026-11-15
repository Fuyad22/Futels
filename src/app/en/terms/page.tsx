import { TermsPage } from "@/components/pages/terms";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/terms",
  title: "Terms of service",
  description:
    "The rules for using Futels: accounts, acceptable use, your content, payments and the beta.",
});

export default function Page() {
  return <TermsPage lang="en" />;
}
