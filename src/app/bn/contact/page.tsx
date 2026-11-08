import { ContactPage } from "@/components/pages/contact";
import { isContactTopic } from "@/lib/contact-topics";
import { webServiceNames } from "@/lib/web-services";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/contact",
  title: "যোগাযোগ",
  description:
    "Futels Technology-এর সাথে যোগাযোগ করুন: ওয়েবসাইট বা অ্যাপ প্রজেক্ট শুরু করুন, Futels-এর কোনো পণ্য নিয়ে জানুন, বা অ্যাকাউন্টে সাহায্য নিন।",
  lang: "bn",
});

export default async function Page({ searchParams }: PageProps<"/bn/contact">) {
  const { topic, services } = await searchParams;
  return <ContactPage lang="bn" defaultTopic={isContactTopic(topic) ? topic : undefined} services={webServiceNames(services)} />;
}
