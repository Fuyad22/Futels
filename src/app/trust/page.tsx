import { TrustPage } from "@/components/pages/trust";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/trust",
  title: "Trust and security at Futels",
  description:
    "How Futels protects accounts, sessions and payments, what is still in progress, and how to report a vulnerability.",
});

export default function Page() {
  return <TrustPage lang="en" />;
}
