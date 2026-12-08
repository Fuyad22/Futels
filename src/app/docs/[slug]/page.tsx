import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DocGuidePage } from "@/components/pages/docs";
import { DOC_GUIDES, docGuide } from "@/lib/docs";
import { pageMetadata } from "@/lib/seo";

// Every guide is written in src/lib/docs.ts and built ahead of time; any other address is "not found".
export const dynamicParams = false;
export const generateStaticParams = () => DOC_GUIDES.map((guide) => ({ slug: guide.slug }));

export async function generateMetadata({ params }: PageProps<"/docs/[slug]">): Promise<Metadata> {
  const guide = docGuide((await params).slug);
  if (!guide) return {};
  return pageMetadata({
    path: `/docs/${guide.slug}`,
    title: guide.slug === "getting-started" ? "Futels দিয়ে শুরু করুন" : `${guide.name} ব্যবহারের গাইড`,
    description: guide.description.bn,
    lang: "bn",
  });
}

export default async function Page({ params }: PageProps<"/docs/[slug]">) {
  const guide = docGuide((await params).slug);
  if (!guide) notFound();
  return <DocGuidePage guide={guide} lang="bn" />;
}
