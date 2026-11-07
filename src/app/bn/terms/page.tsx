import { TermsPage } from "@/components/pages/terms";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/terms",
  title: "সেবার শর্তাবলি",
  description:
    "Futels ব্যবহারের নিয়ম: অ্যাকাউন্ট, গ্রহণযোগ্য ব্যবহার, আপনার কনটেন্ট, পেমেন্ট আর বেটা।",
  lang: "bn",
});

export default function Page() {
  return <TermsPage lang="bn" />;
}
