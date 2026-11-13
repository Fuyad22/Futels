// futels.com's Content Security Policy, in one place. Used by next.config.ts (the default policy) and by
// scripts/csp-hashes.mts (the strict policy for each static page, made after the build).
//
// Two shapes:
//  - default: scripts from this site, plus Clerk and Cloudflare for the sign-in pages, plus inline scripts
//    ('unsafe-inline'). Used for pages built on request (login, sign-up, dashboard, API), where an inline
//    script's text can't be known in advance.
//  - strict: only scripts from this site and the exact inline scripts listed by hash. No 'unsafe-inline', so a
//    script injected by an attacker is refused. Used for every static page, which is almost the whole site,
//    and doesn't need Clerk's scripts at all.

const dev = process.env.NODE_ENV === "development";
const clerkDev = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.startsWith("pk_test") || dev;
const clerk = ["https://clerk.futels.com", ...(clerkDev ? ["https://*.clerk.accounts.dev"] : [])].join(" ");

const common = [
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
];

/** @param inlineScriptHashes exact inline scripts to allow, like `'sha256-…'`; leave out for the default policy. */
export function contentSecurityPolicy(inlineScriptHashes?: string[]): string {
  if (inlineScriptHashes) {
    return [
      "default-src 'self'",
      `script-src 'self' ${inlineScriptHashes.join(" ")}`,
      "img-src 'self' data: blob:",
      "connect-src 'self' https://formspree.io", // the contact form's copy goes to Formspree from the browser
      "frame-src 'none'",
      ...common,
    ].join("; ");
  }
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline' ${clerk} https://cdn.protect.clerk.com https://challenges.cloudflare.com${dev ? " 'unsafe-eval'" : ""}`,
    "img-src 'self' data: blob: https://img.clerk.com",
    `connect-src 'self' ${clerk} https://clerk-telemetry.com https://*.protect.clerk.com https://*.protect.clerk.com:* https://formspree.io${dev ? " ws:" : ""}`,
    "frame-src https://challenges.cloudflare.com",
    ...common,
  ].join("; ");
}
