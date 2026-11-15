import { FutelsShieldPage } from "@/components/pages/futels-shield";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/futels-shield",
  title: "Futels Shield: scam protection for Android",
  description:
    "Futels Shield tells you in Bangla which messages and links may be scams and stops calls from numbers you block. Free for Android, and nothing leaves your phone.",
});

export default function Page() {
  return <FutelsShieldPage lang="en" />;
}
