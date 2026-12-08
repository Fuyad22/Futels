import { DocsIndexPage } from "@/components/pages/docs";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/docs",
  title: "Futels guides: how to use every app and service",
  description:
    "Step-by-step guides to every Futels app and service: Futels Shield, ফসলবন্ধু (Futels Agriculture), Futels Climate, Futels AI, Futels Education, Futels Security and our services.",
});

export default function Page() {
  return <DocsIndexPage lang="en" />;
}
