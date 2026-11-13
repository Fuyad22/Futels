import { FutelsShieldPrivacyPage } from "@/components/pages/futels-shield-privacy";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/futels-shield/privacy",
  title: "Futels Shield privacy policy",
  description: "What the Futels Shield app handles: your messages, links and phone numbers stay on your phone, and the app cannot use the internet.",
});

export default function Page() {
  return <FutelsShieldPrivacyPage lang="en" />;
}
