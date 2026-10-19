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

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async redirects() {
    return [{ source: "/index", destination: "/", permanent: true }];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
