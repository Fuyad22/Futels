import { FutelsAiPage } from "@/components/pages/futels-ai";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/futels-ai",
  title: "Futels AI: AI for everyday work, in Bangla and English",
  description:
    "Chat, write business messages, turn client feedback into a to-do list and make exam questions. Choose the AI that answers: Padma, Meghna, Teesta, or Shapla, our own.",
});

export default function Page() {
  return <FutelsAiPage lang="en" />;
}
