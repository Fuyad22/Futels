import type { NextConfig } from "next";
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

// Content Security Policy for futels.com's own pages: scripts, styles, images and connections
// only from here and the few services the site uses (Clerk for sign-in, with Cloudflare's bot
// check; Formspree for the contact form). Without nonces, so pages stay static and fast:
// inline scripts are allowed (Next.js writes its page data that way), scripts from anywhere
// else are not. Education, AI (their own apps) and Agriculture (Flutter) keep the headers above.
const clerkDev = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.startsWith("pk_test") || process.env.NODE_ENV === "development";
const clerk = ["https://clerk.futels.com", ...(clerkDev ? ["https://*.clerk.accounts.dev"] : [])].join(" ");
const dev = process.env.NODE_ENV === "development";
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${clerk} https://cdn.protect.clerk.com https://challenges.cloudflare.com${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://img.clerk.com",
  "font-src 'self' data:",
  `connect-src 'self' ${clerk} https://clerk-telemetry.com https://*.protect.clerk.com https://*.protect.clerk.com:* https://formspree.io${dev ? " ws:" : ""}`,
  "frame-src https://challenges.cloudflare.com",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

// Futels Education and Futels AI are separate Next.js apps ("zones", see src/lib/zones.ts)
// served at www.futels.com/futels-education and /futels-ai: their basePath is that path, and
// these rewrites forward it, pages and assets alike, to their own deployments.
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
      // Everything except the other apps' paths gets the full policy (it replaces the
      // frame-ancestors-only one above; later rules win).
      {
        source: "/((?!futels-agriculture|futels-education|futels-ai).*)",
        headers: [{ key: "Content-Security-Policy", value: contentSecurityPolicy }],
      },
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
