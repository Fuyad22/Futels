import type { Metadata } from "next";
import { FounderPage } from "@/components/pages/founder";
import { pageMetadata } from "@/lib/seo";

const base = pageMetadata({
  path: "/founder",
  title: "Fuyad Hassan, Founder & CEO",
  description:
    "Fuyad Hassan is the founder and CEO of Futels Technology, a software company in Bangladesh. A full-stack and machine-learning developer who builds every Futels product.",
});

// Link previews (WhatsApp, LinkedIn, Facebook, X) show his photo, not the company picture.
const photo = { url: "/team/fuyad-hassan.jpg", width: 800, height: 800, alt: "Fuyad Hassan, Founder & CEO of Futels Technology" };

export const metadata: Metadata = {
  ...base,
  openGraph: { ...base.openGraph, type: "profile", firstName: "Fuyad", lastName: "Hassan", images: [photo] },
  twitter: { ...base.twitter, card: "summary", images: [photo] },
};

export default function Page() {
  return <FounderPage lang="en" />;
}
