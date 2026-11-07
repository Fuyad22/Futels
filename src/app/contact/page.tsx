import { ContactPage } from "@/components/pages/contact";
import { isContactTopic } from "@/lib/contact-topics";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/contact",
  title: "Contact",
  description:
    "Contact Futels Technology: start a website or app project, ask about a Futels product, or get help with your account.",
});

export default async function Page({ searchParams }: PageProps<"/contact">) {
  const { topic } = await searchParams;
  return <ContactPage lang="en" defaultTopic={isContactTopic(topic) ? topic : undefined} />;
}
