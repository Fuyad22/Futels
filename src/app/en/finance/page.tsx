import { FinancePage } from "@/components/pages/finance";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/finance",
  title: "Futels Finance: budgets, bookkeeping and money tools",
  description: "Futels Finance: budgets, cash flow planning, pricing and bookkeeping setup for small businesses in Bangladesh, plus finance software tools.",
});

export default function Page() {
  return <FinancePage lang="en" />;
}
