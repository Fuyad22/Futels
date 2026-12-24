import { ContactPage } from "@/components/pages/contact";
import { isContactTopic } from "@/lib/contact-topics";
import { kindLine } from "@/lib/developer-page";
import { webServiceNames } from "@/lib/web-services";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/contact",
  title: "Contact Futels: start a project or get help",
  description:
    "Contact Futels Technology: start a website or app project, ask about a Futels product, or get help with your account.",
});

export default async function Page({ searchParams }: PageProps<"/en/contact">) {
  const { topic, services, kind } = await searchParams;
  return <ContactPage lang="en" defaultTopic={isContactTopic(topic) ? topic : undefined} services={webServiceNames(services)} opening={kindLine(kind, "en")} />;
}
