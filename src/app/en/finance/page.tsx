import { FinancePage } from "@/components/pages/finance";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/finance",
  title: "Futels Finance: profit and loan calculators, money plans",
  description: "See how much you keep of every ৳100 you sell. Free profit, loan and savings calculators, and help with money plans and bank loan papers in Bangladesh.",
});

export default function Page() {
  return <FinancePage lang="en" />;
}
