import { FutelsLibraryPage } from "@/components/pages/futels-library";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/futels-library",
  title: "Books, research and theses in one place",
  description:
    "Futels Library: find any book and read the free ones right here. Bangla classics, research papers and theses from around the world, and NCTB school textbooks. Free, no account.",
});

export default function Page() {
  return <FutelsLibraryPage lang="en" />;
}
