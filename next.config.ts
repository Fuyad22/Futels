import type { NextConfig } from "next";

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

// Futels Education is a separate Next.js app (repo Fuyad22/futels-education) served at
// www.futels.com/futels-education as a "zone": its basePath is /futels-education, and
// these rewrites forward that path, pages and assets alike, to its own deployment.
const EDUCATION_ORIGIN = (process.env.FUTELS_EDUCATION_ORIGIN || "https://futels-education.vercel.app").replace(/\/$/, "");
// Futels AI (repo Fuyad22/futels-ai) works the same way at www.futels.com/futels-ai.
const AI_ORIGIN = (process.env.FUTELS_AI_ORIGIN || "https://futels-ai.vercel.app").replace(/\/$/, "");
// Futels Agriculture's farmer app is Flutter, built to static files in public/futels-agriculture
// by futels-agriculture/app/tool/publish_web.sh. Files there are served as they are; the bare
// path needs its index.html.

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The union / ward boundaries are read from disk by /api/places (src/lib/places.ts).
  outputFileTracingIncludes: { "/api/places": ["./src/data/bd-places.json"] },
  async redirects() {
    return [{ source: "/index", destination: "/", permanent: true }];
  },
  async rewrites() {
    return [
      { source: "/futels-education", destination: `${EDUCATION_ORIGIN}/futels-education` },
      { source: "/futels-education/:path+", destination: `${EDUCATION_ORIGIN}/futels-education/:path+` },
      { source: "/futels-ai", destination: `${AI_ORIGIN}/futels-ai` },
      { source: "/futels-ai/:path+", destination: `${AI_ORIGIN}/futels-ai/:path+` },
      { source: "/futels-agriculture", destination: "/futels-agriculture/index.html" },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // The farmer app may ask for the phone's location (for the local weather forecast) on its
      // own pages only; everywhere else it stays off. Later rules override earlier ones.
      ...["/futels-agriculture", "/futels-agriculture/:path*"].map((source) => ({
        source,
        headers: [{ key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self), browsing-topics=()" }],
      })),
      // The ফসলবন্ধু Android app (public/downloads), so phones save it as an installable app.
      {
        source: "/downloads/:file*.apk",
        headers: [
          { key: "Content-Type", value: "application/vnd.android.package-archive" },
          { key: "Content-Disposition", value: "attachment" },
        ],
      },
    ];
  },
};

export default nextConfig;
