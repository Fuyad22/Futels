import type { Metadata } from "next";
import { FounderPage } from "@/components/pages/founder";
import { pageMetadata } from "@/lib/seo";

const base = pageMetadata({
  path: "/founder",
  // The English spelling stays in the title and description so a search for "Fuyad Hassan" matches this page.
  title: "Fuyad Hassan (ফুয়াদ হাসান), প্রতিষ্ঠাতা ও সিইও",
  description:
    "Fuyad Hassan (ফুয়াদ হাসান) বাংলাদেশের সফটওয়্যার কোম্পানি Futels Technology-এর প্রতিষ্ঠাতা ও সিইও। ফুল-স্ট্যাক ও মেশিন লার্নিং ডেভেলপার, যিনি Futels-এর প্রতিটি পণ্য তৈরি করেন।",
  lang: "bn",
});

// Link previews (WhatsApp, LinkedIn, Facebook, X) show his photo, not the company picture.
const photo = { url: "/team/fuyad-hassan.jpg", width: 800, height: 800, alt: "ফুয়াদ হাসান, Futels Technology-এর প্রতিষ্ঠাতা ও সিইও" };

export const metadata: Metadata = {
  ...base,
  openGraph: { ...base.openGraph, type: "profile", firstName: "Fuyad", lastName: "Hassan", images: [photo] },
  twitter: { ...base.twitter, card: "summary", images: [photo] },
};

export default function Page() {
  return <FounderPage lang="bn" />;
}
