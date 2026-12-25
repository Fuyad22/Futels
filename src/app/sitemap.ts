import type { MetadataRoute } from "next";
import { hasBangla, href } from "@/lib/i18n-paths";
import { connection } from "next/server";
import { DOC_GUIDES } from "@/lib/docs";
import { publishedNews } from "@/lib/news-store";
import { siteUrl } from "@/lib/site-url";

type Entry = MetadataRoute.Sitemap[number];

// Made on each request, so posts published in the admin dashboard are listed straight away.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const news = await publishedNews();
  const base = siteUrl();
  const updated = new Date("2026-10-19");
  const bangla = new Date("2026-11-07");
  const pages: (Omit<Entry, "url"> & { path: string })[] = [
    { path: "/", lastModified: bangla, changeFrequency: "weekly", priority: 1 },
    { path: "/store", lastModified: new Date("2026-11-14"), changeFrequency: "weekly", priority: 0.8 },
    { path: "/upcoming", lastModified: new Date("2026-12-04"), changeFrequency: "monthly", priority: 0.6 },
    { path: "/finance", lastModified: new Date("2026-11-13"), changeFrequency: "monthly", priority: 0.7 },
    { path: "/futels-web", lastModified: bangla, changeFrequency: "monthly", priority: 0.7 },
    { path: "/futels-developer", lastModified: new Date("2026-12-24"), changeFrequency: "monthly", priority: 0.7 },
    { path: "/developers", lastModified: new Date("2026-12-22"), changeFrequency: "monthly", priority: 0.7 },
    { path: "/developers/docs", lastModified: new Date("2026-12-22"), changeFrequency: "weekly", priority: 0.6 },
    { path: "/futels-shield", lastModified: new Date("2026-11-13"), changeFrequency: "monthly", priority: 0.7 },
    { path: "/futels-shield/privacy", lastModified: new Date("2026-11-13"), changeFrequency: "yearly", priority: 0.4 },
    { path: "/futels-security", lastModified: new Date("2026-12-25"), changeFrequency: "monthly", priority: 0.7 },
    { path: "/futels-library", lastModified: new Date("2026-12-15"), changeFrequency: "weekly", priority: 0.7 },
    { path: "/futels-climate", lastModified: new Date("2026-12-23"), changeFrequency: "daily", priority: 0.7 },
    { path: "/founder", lastModified: bangla, changeFrequency: "monthly", priority: 0.7 },
    { path: "/contact", lastModified: bangla, changeFrequency: "yearly", priority: 0.8 },
    { path: "/news", lastModified: new Date(news[0]?.date ?? "2026-12-05"), changeFrequency: "weekly", priority: 0.7 },
    ...news.map((post) => ({ path: `/news/${post.slug}`, lastModified: new Date(post.date), changeFrequency: "yearly" as const, priority: 0.5 })),
    { path: "/docs", lastModified: new Date(DOC_GUIDES.map((guide) => guide.updated).sort().at(-1) ?? "2026-12-08"), changeFrequency: "monthly", priority: 0.7 },
    ...DOC_GUIDES.map((guide) => ({ path: `/docs/${guide.slug}`, lastModified: new Date(guide.updated), changeFrequency: "monthly" as const, priority: 0.6 })),
    { path: "/work", lastModified: bangla, changeFrequency: "monthly", priority: 0.7 },
    // Futels Agriculture's product page (its web app at /futels-agriculture/app points here as canonical); Education and AI have their own sitemaps.
    { path: "/futels-agriculture", lastModified: new Date("2026-12-17"), changeFrequency: "monthly", priority: 0.7 },
    { path: "/trust", lastModified: new Date("2026-12-23"), changeFrequency: "monthly", priority: 0.6 },
    { path: "/privacy", lastModified: new Date("2026-12-23"), changeFrequency: "yearly", priority: 0.4 },
    { path: "/terms", lastModified: bangla, changeFrequency: "yearly", priority: 0.4 },
    { path: "/refund", lastModified: new Date("2026-11-07"), changeFrequency: "yearly", priority: 0.4 },
    { path: "/signup", lastModified: updated, changeFrequency: "monthly", priority: 0.5 },
    { path: "/login", lastModified: updated, changeFrequency: "yearly", priority: 0.3 },
  ];
  const url = (path: string) => (path === "/" ? base : `${base}${path}`);

  // Each page with a Bangla version is listed in both languages, each naming the other (hreflang).
  return pages.flatMap(({ path, ...entry }) => {
    if (!hasBangla(path)) return [{ ...entry, url: url(path) }];
    const languages = { en: url(href("en", path)), bn: url(path) };
    return [
      { ...entry, url: url(path), alternates: { languages } },
      { ...entry, url: url(href("en", path)), alternates: { languages } },
    ];
  });
}
