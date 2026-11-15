import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";

// Public pages are crawlable; signed-in areas and private client review links aren't.
// This is the only robots.txt crawlers read for www.futels.com, so it also covers the
// zones served under it (Futels Education, Futels AI) and lists their sitemaps.
export default function robots(): MetadataRoute.Robots {
  const base = siteUrl();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/dashboard", "/approvals", "/new", "/r/", "/api/", "/downloads/", "/updates/",
        "/futels-education/app", "/futels-education/courses/my", "/futels-ai/api/",
      ],
    },
    sitemap: [`${base}/sitemap.xml`, `${base}/futels-education/sitemap.xml`, `${base}/futels-ai/sitemap.xml`],
  };
}
