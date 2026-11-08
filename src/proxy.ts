import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { zoneOrigin } from "@/lib/zones";

// Clerk reads the session on every request. Each private page and action checks it
// itself with requireUser() (src/lib/auth/session.ts), which sends signed-out
// visitors to our own /login (not Clerk's hosted page) and back afterwards.
// English is the default everywhere: an address opens exactly as written, and the
// Bangla pages (/bn/…) open only from the বাংলা switch or a Bangla link.
const clerk = clerkMiddleware({ signInUrl: "/login", signUpUrl: "/signup" });

export default function proxy(request: NextRequest, event: NextFetchEvent) {
  // Link prefetches inside Futels Education and Futels AI ("segment prefetches", marked by the
  // next-router-segment-prefetch header) came back 404 through the next.config.ts rewrites:
  // Vercel answered them from this app instead of forwarding them. Forwarded from here, the
  // app gets the request exactly as the browser sent it. Only these requests reach this
  // branch (see the matcher), so ordinary page loads in those apps never wait on the proxy.
  const zone = zoneOrigin(request.nextUrl.pathname);
  if (zone) return NextResponse.rewrite(new URL(request.nextUrl.pathname + request.nextUrl.search, zone));
  return clerk(request, event);
}

export const config = {
  matcher: [
    // Everything except Next internals, static files and the other apps served
    // under futels.com (/futels-education, /futels-ai, /futels-agriculture),
    // which run their own Clerk middleware or have no accounts.
    "/((?!_next|futels-education|futels-ai|futels-agriculture|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|apk|webmanifest)).*)",
    "/(api|trpc)(.*)",
    // Segment prefetches for the other apps only (see above). Written out in full: Next reads
    // this config at build time and won't follow a shared constant.
    { source: "/futels-education", has: [{ type: "header", key: "next-router-segment-prefetch" }] },
    { source: "/futels-education/:path*", has: [{ type: "header", key: "next-router-segment-prefetch" }] },
    { source: "/futels-ai", has: [{ type: "header", key: "next-router-segment-prefetch" }] },
    { source: "/futels-ai/:path*", has: [{ type: "header", key: "next-router-segment-prefetch" }] },
  ],
};
