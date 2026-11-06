import type { MetadataRoute } from "next";
import { NEWS } from "@/lib/news";
import { siteUrl } from "@/lib/site-url";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const updated = new Date("2026-10-19");
  return [
    { url: base, lastModified: updated, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/futels-web`, lastModified: new Date("2026-10-23"), changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/founder`, lastModified: new Date("2026-10-31"), changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/contact`, lastModified: new Date("2026-11-03"), changeFrequency: "yearly", priority: 0.8 },
    { url: `${base}/news`, lastModified: new Date(NEWS[0].date), changeFrequency: "weekly", priority: 0.7 },
    ...NEWS.map((post) => ({ url: `${base}/news/${post.slug}`, lastModified: new Date(post.date), changeFrequency: "yearly" as const, priority: 0.5 })),
    { url: `${base}/work`, lastModified: new Date("2026-10-23"), changeFrequency: "monthly", priority: 0.7 },
    // Futels Agriculture's web app is static files here; Education and AI have their own sitemaps.
    { url: `${base}/futels-agriculture`, lastModified: new Date("2026-10-23"), changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/trust`, lastModified: updated, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/privacy`, lastModified: updated, changeFrequency: "yearly", priority: 0.4 },
    { url: `${base}/terms`, lastModified: updated, changeFrequency: "yearly", priority: 0.4 },
    { url: `${base}/signup`, lastModified: updated, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/login`, lastModified: updated, changeFrequency: "yearly", priority: 0.3 },
  ];
}
