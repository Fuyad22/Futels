import { ContactPage } from "@/components/pages/contact";
import { PrivateAddress } from "@/components/private-address";
import { isContactTopic } from "@/lib/contact-topics";
import { kindLine } from "@/lib/developer-page";
import { needLine } from "@/lib/finance";
import { securityLine } from "@/lib/security-plans";
import { webServiceNames } from "@/lib/web-services";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/contact",
  title: "Contact Futels: start a project or get help",
  description:
    "Contact Futels Technology: start a website or app project, ask about a Futels product, or get help with your account.",
});

export default async function Page({ searchParams }: PageProps<"/en/contact">) {
  const { topic, services, kind, need, plan, site } = await searchParams;
  return (
    <>
      <PrivateAddress name="site" />
      <ContactPage lang="en" defaultTopic={isContactTopic(topic) ? topic : undefined} services={webServiceNames(services)} opening={kindLine(kind, "en") ?? needLine(need, "en") ?? securityLine(plan, site, "en")} />
    </>
  );
}
