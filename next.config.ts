import type { NextConfig } from "next";
import { contentSecurityPolicy as contentSecurityPolicyFor } from "./src/lib/csp-policy";
import { EDUCATION_ORIGIN } from "./src/lib/zones";

// Sent with every response. The /trust page describes these, so keep it in sync.
const securityHeaders = [
  // Browsers remember to use HTTPS only (two years).
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  // No embedding in other sites (clickjacking protection for the approve button).
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  // Don't guess file types.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Other sites see only our domain, never full URLs (review links stay private).
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
];

// The Content Security Policy is in src/lib/csp-policy.ts. This is the default one (it still allows inline
// scripts, for pages built on request such as login and the dashboard). After the build,
// scripts/csp-hashes.mts gives every static page its own strict policy that lists that page's inline scripts
// by hash and drops 'unsafe-inline'. Education, AI (their own apps) and Agriculture (Flutter) keep the headers above.
const contentSecurityPolicy = contentSecurityPolicyFor();

// Futels Education is a separate Next.js app (a "zone", see src/lib/zones.ts) served at
// www.futels.com/futels-education: its basePath is that path, and these rewrites forward it, pages and
// assets alike, to its own deployment. Futels AI (/futels-ai) is a page of this site.
// Futels Agriculture's farmer app is Flutter, built to static files in public/futels-agriculture
// by futels-agriculture/app/tool/publish_web.sh. Files there are served as they are; the bare
// path needs its index.html.

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // News pictures are uploaded through a server action (lib/news-admin-actions.ts): shrunk in the browser to
  // under 1 MB first, plus room for the form's own bytes.
  experimental: { serverActions: { bodySizeLimit: "2mb" } },
  // The union / ward boundaries are read from disk by /api/places (src/lib/places.ts).
  outputFileTracingIncludes: {
    "/api/places": ["./src/data/bd-places.json"],
    // The Android app files are read from disk by these two routes (src/lib/apk.ts).
    "/downloads/[file]": ["./apk/**"],
    "/updates/[file]": ["./apk/**"],
  },
  async redirects() {
    return [
      { source: "/index", destination: "/", permanent: true },
      // Futels AI used to be a separate app with its own pages (/futels-ai/chat, …). It is one page now.
      { source: "/futels-ai/:path+", destination: "/futels-ai", permanent: false },
    ];
  },
  async rewrites() {
    return [
      { source: "/futels-education", destination: `${EDUCATION_ORIGIN}/futels-education` },
      { source: "/futels-education/:path+", destination: `${EDUCATION_ORIGIN}/futels-education/:path+` },
      { source: "/futels-agriculture", destination: "/futels-agriculture/index.html" },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Everything except the other apps' paths gets the full policy (it replaces the
      // frame-ancestors-only one above; later rules win).
      {
        source: "/((?!futels-agriculture|futels-education).*)",
        headers: [{ key: "Content-Security-Policy", value: contentSecurityPolicy }],
      },
      // The farmer app may ask for the phone's location (for the local weather forecast) on its
      // own pages only; everywhere else it stays off. Later rules override earlier ones.
      ...["/futels-agriculture", "/futels-agriculture/:path*"].map((source) => ({
        source,
        headers: [{ key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self), browsing-topics=()" }],
      })),
    ];
  },
};

export default nextConfig;
