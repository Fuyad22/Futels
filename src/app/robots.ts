import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";

// Public pages are crawlable; signed-in areas and private client review links aren't.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/dashboard", "/approvals", "/new", "/r/", "/verify-email", "/login/mfa", "/reset-password", "/api/"],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
