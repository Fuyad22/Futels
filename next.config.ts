import type { NextConfig } from "next";
import { EMBED_POLICY } from "./src/lib/climate/embed-policy";
import { contentSecurityPolicy as contentSecurityPolicyFor } from "./src/lib/csp-policy";
import { AI_ORIGIN, EDUCATION_ORIGIN } from "./src/lib/zones";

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

// Futels Education and Futels AI are separate Next.js apps ("zones", see src/lib/zones.ts)
// served at www.futels.com/futels-education and /futels-ai: their basePath is that path, and
// these rewrites forward it, pages and assets alike, to their own deployments.
// Futels Agriculture's farmer app is Flutter, built to static files in public/futels-agriculture/app
// by futels-agriculture/app/tool/publish_web.sh. Files there are served as they are; the bare
// path needs its index.html. /futels-agriculture itself is the product page (src/app/futels-agriculture).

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
    return [{ source: "/index", destination: "/", permanent: true }];
  },
  async rewrites() {
    return [
      { source: "/futels-education", destination: `${EDUCATION_ORIGIN}/futels-education` },
      { source: "/futels-education/:path+", destination: `${EDUCATION_ORIGIN}/futels-education/:path+` },
      { source: "/futels-ai", destination: `${AI_ORIGIN}/futels-ai` },
      { source: "/futels-ai/:path+", destination: `${AI_ORIGIN}/futels-ai/:path+` },
      { source: "/futels-agriculture/app", destination: "/futels-agriculture/app/index.html" },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Everything except the other apps' paths gets the full policy (it replaces the
      // frame-ancestors-only one above; later rules win).
      {
        source: "/((?!futels-agriculture/app|futels-education|futels-ai|embed/).*)",
        headers: [{ key: "Content-Security-Policy", value: contentSecurityPolicy }],
      },
      // The weather box other websites put on their pages (src/app/embed): any site may frame it. A
      // frame-ancestors rule wins over the X-Frame-Options: DENY above in every current browser.
      { source: "/embed/:path*", headers: [{ key: "Content-Security-Policy", value: EMBED_POLICY }, { key: "X-Frame-Options", value: "ALLOWALL" }] },
      // Pictures, films, icons and the domain check: browsers keep them for a day instead of asking again on every page.
      ...["/media/:path*", "/icons/:path*", "/screens/:path*", "/team/:path*", "/domain-guard.js"].map((source) => ({
        source,
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      })),
      // Fonts have a fingerprint in their name (brand/scripts/trim_fonts.py), so a changed font is a new file: kept for a year.
      { source: "/fonts/:file(.+\\.[0-9a-f]{8}\\.woff2)", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      // The farmer app: every release has its own folder, v/<fingerprint of its files>, and its fonts have a fingerprint in
      // their name (futels-agriculture/app/tool/web_release.py). So both are kept for a year. Its index.html is asked for again
      // on every visit, and says which folder is the newest.
      ...["/futels-agriculture/app/v/:path+", "/futels-agriculture/app/fonts/:path+"].map((source) => ({
        source,
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      })),
      // The app itself, for new browsers and for older ones, is packed before it gets here, tighter than Vercel would (720 instead
      // of 910 KB, and 670 instead of 850). no-transform: leave it so.
      ...[["main.dart.wasm.br", "application/wasm"], ["main.dart.js", "application/javascript; charset=utf-8"]].map(([file, type]) => ({
        source: `/futels-agriculture/app/v/:version/${file}`,
        headers: [
          { key: "Content-Type", value: type },
          { key: "Content-Encoding", value: "br" },
          { key: "Cache-Control", value: "public, max-age=31536000, immutable, no-transform" },
        ],
      })),
      // The farmer app and Futels Climate may ask for the phone's location (to find the local weather) on their
      // own pages only; everywhere else it stays off. Later rules override earlier ones.
      ...["/futels-agriculture/app", "/futels-agriculture/app/:path*", "/futels-climate", "/en/futels-climate"].map((source) => ({
        source,
        headers: [{ key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self), browsing-topics=()" }],
      })),
    ];
  },
};

export default nextConfig;
