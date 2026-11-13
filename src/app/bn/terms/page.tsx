import { TermsPage } from "@/components/pages/terms";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/terms",
  title: "ব্যবহারের শর্ত",
  description:
    "Futels ব্যবহারের নিয়ম: অ্যাকাউন্ট, কীভাবে ব্যবহার করবেন, আপনার কনটেন্ট, পেমেন্ট আর বেটা।",
  lang: "bn",
});

export default function Page() {
  return <TermsPage lang="bn" />;
}
