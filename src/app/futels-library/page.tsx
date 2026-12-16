import { FutelsLibraryPage } from "@/components/pages/futels-library";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/futels-library",
  title: "বই, গবেষণা আর থিসিস, সব এক জায়গায়",
  description:
    "Futels Library: যেকোনো বই খুঁজুন আর ফ্রি বইগুলো এখানেই পড়ুন। বাংলা ক্লাসিক, সারা বিশ্বের গবেষণাপত্র আর থিসিস, আর NCTB পাঠ্যবই। ফ্রি, অ্যাকাউন্ট লাগে না।",
  lang: "bn",
});

export default function Page() {
  return <FutelsLibraryPage lang="bn" />;
}
