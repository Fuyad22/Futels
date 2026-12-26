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
  title: "Futels-এর সাথে যোগাযোগ: প্রজেক্ট শুরু বা সাহায্য",
  description:
    "Futels Technology-এর সাথে যোগাযোগ করুন: ওয়েবসাইট বা অ্যাপ প্রজেক্ট শুরু করুন, Futels-এর কোনো পণ্য নিয়ে জানুন, বা অ্যাকাউন্টে সাহায্য নিন।",
  lang: "bn",
});

export default async function Page({ searchParams }: PageProps<"/contact">) {
  const { topic, services, kind, need, plan, site } = await searchParams;
  return (
    <>
      <PrivateAddress name="site" />
      <ContactPage lang="bn" defaultTopic={isContactTopic(topic) ? topic : undefined} services={webServiceNames(services)} opening={kindLine(kind, "bn") ?? needLine(need, "bn") ?? securityLine(plan, site, "bn")} />
    </>
  );
}
