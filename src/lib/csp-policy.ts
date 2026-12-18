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

// Google Tag Manager and the Google Analytics tag it loads (see src/app/layout.tsx).
const googleScripts = "https://www.googletagmanager.com";
const googleConnect = "https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com";
const googleImages = "https://www.googletagmanager.com https://*.google-analytics.com";

// Futels Library: book covers from Open Library (which sends some on to the Internet Archive's servers), and the
// Internet Archive's book reader in a frame.
// futels.com's own frames: the weather box preview on /developers (src/app/embed).
const libraryImages = "https://covers.openlibrary.org https://archive.org https://*.archive.org";
const libraryFrames = "https://archive.org";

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
      `script-src 'self' https://challenges.cloudflare.com ${googleScripts} ${inlineScriptHashes.join(" ")}`, // Cloudflare: the forms' Turnstile check
      `img-src 'self' data: blob: ${googleImages} ${libraryImages}`,
      `connect-src 'self' https://formspree.io ${googleConnect}`, // Formspree: the contact form's copy, sent from the browser
      `frame-src 'self' https://challenges.cloudflare.com ${libraryFrames}`,
      ...common,
    ].join("; ");
  }
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline' ${clerk} https://cdn.protect.clerk.com https://challenges.cloudflare.com ${googleScripts}${dev ? " 'unsafe-eval'" : ""}`,
    `img-src 'self' data: blob: https://img.clerk.com ${googleImages} ${libraryImages}`,
    `connect-src 'self' ${clerk} https://clerk-telemetry.com https://*.protect.clerk.com https://*.protect.clerk.com:* https://formspree.io ${googleConnect}${dev ? " ws:" : ""}`,
    `frame-src 'self' https://challenges.cloudflare.com ${libraryFrames}`,
    ...common,
  ].join("; ");
}
