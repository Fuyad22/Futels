import { FutelsAgriculturePage } from "@/components/pages/futels-agriculture";
import { agricultureMetadata } from "@/lib/agriculture-seo";

export const metadata = agricultureMetadata("bn");

export default function Page() {
  return <FutelsAgriculturePage lang="bn" />;
}
