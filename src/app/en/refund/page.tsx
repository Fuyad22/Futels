import { RefundPage } from "@/components/pages/refund";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/refund",
  title: "Refund and cancellation policy",
  description:
    "When Futels refunds a payment, how to cancel a subscription or a project, and how long a refund takes.",
});

export default function Page() {
  return <RefundPage lang="en" />;
}
