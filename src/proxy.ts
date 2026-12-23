import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { MAIN_ORIGIN, STORE_HOST } from "@/lib/store-host";
import { zoneOrigin } from "@/lib/zones";

// Clerk reads the session on every request. Each private page and action checks it
// itself with requireUser() (src/lib/auth/session.ts), which sends signed-out
// visitors to our own /login (not Clerk's hosted page) and back afterwards.
// Bangla is the default everywhere: a page opens in Bangla at its plain address (/founder), and its
// English version is under /en (/en/founder). Old Bangla addresses (/bn/…) are sent to the plain address.
// The signed-in pages show a loading outline while they are prepared (dashboard/loading.tsx). A signed-out
// visitor is sent to /login from here, at once, so they never see that outline first.
const CLERK_CONFIGURED = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);
const isPrivatePage = createRouteMatcher(["/dashboard(.*)", "/admin(.*)", "/approvals(.*)", "/new", "/new/(.*)", "/oauth/authorize"]);
const clerk = clerkMiddleware(
  async (auth, request) => {
    if (!isPrivatePage(request)) return;
    // Always a redirect to /login (auth.protect() answers some in-page requests with "not found" instead).
    const { userId, redirectToSignIn } = await auth();
    if (!userId) return redirectToSignIn();
  },
  { signInUrl: "/login", signUpUrl: "/signup" },
);

// store.futels.com shows the Futels Store at its root (Bangla) and at /en (English), through the internal pages
// /store-site/bn and /store-site (the same store, with links back to www.futels.com). Any other page asked for on
// the store address is sent to the same page on www.futels.com. (Files, like APK downloads, never
// reach the proxy.)
function storeHost(request: NextRequest) {
  const host = (request.headers.get("host") ?? "").split(":")[0].toLowerCase();
  if (host !== STORE_HOST) return null;
  const { pathname, search } = request.nextUrl;
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  if (path === "/") return NextResponse.rewrite(new URL(`/store-site/bn${search}`, request.url));
  if (path === "/en") return NextResponse.rewrite(new URL(`/store-site${search}`, request.url));
  if (path === "/store" || path === "/bn" || path === "/bn/store" || path === "/store-site/bn") return NextResponse.redirect(new URL(`/${search}`, request.url), 308);
  if (path === "/en/store" || path === "/store-site") return NextResponse.redirect(new URL(`/en${search}`, request.url), 308);
  return NextResponse.redirect(`${MAIN_ORIGIN}${pathname}${search}`, 307);
}

export default function proxy(request: NextRequest, event: NextFetchEvent) {
  const store = storeHost(request);
  if (store) return store;
  // The internal store pages only exist for the store address; anywhere else they are just /store.
  const { pathname, search } = request.nextUrl;
  if (pathname === "/store-site" || pathname === "/store-site/bn") {
    return NextResponse.redirect(new URL(pathname === "/store-site" ? "/en/store" : "/store", request.url), 308);
  }
  // The old Bangla addresses (/bn, /bn/founder) now are the plain ones (/, /founder).
  if (pathname === "/bn" || pathname.startsWith("/bn/")) {
    return NextResponse.redirect(new URL(`${pathname === "/bn" ? "/" : pathname.slice(3)}${search}`, request.url), 308);
  }

  // Link prefetches inside Futels Education and Futels AI ("segment prefetches", marked by the
  // next-router-segment-prefetch header) came back 404 through the next.config.ts rewrites:
  // Vercel answered them from this app instead of forwarding them. Forwarded from here, the
  // app gets the request exactly as the browser sent it. Only these requests reach this
  // branch (see the matcher), so ordinary page loads in those apps never wait on the proxy.
  // The paid API and the AI connector use their own keys (lib/api), never a Clerk session; the weather box
  // (app/embed) is shown inside other websites and has no accounts.
  // The OAuth endpoints for AI apps (app/oauth, app/.well-known) are called by those apps' servers, also cookie-free;
  // only the consent page (/oauth/authorize) needs the person's session.
  if (pathname.startsWith("/api/v1") || pathname === "/api/mcp" || pathname.startsWith("/embed/") || pathname.startsWith("/.well-known/oauth-") || ["/oauth/token", "/oauth/register", "/oauth/revoke"].includes(pathname)) {
    return NextResponse.next();
  }

  const zone = zoneOrigin(request.nextUrl.pathname);
  if (zone) return NextResponse.rewrite(new URL(request.nextUrl.pathname + request.nextUrl.search, zone));
  // Without Clerk's keys (the automatic tests on GitHub run without secrets) Clerk would fail every request.
  // Public pages then work as usual and the signed-in pages send visitors to /login. The live site has the keys.
  if (!CLERK_CONFIGURED) return isPrivatePage(request) ? NextResponse.redirect(new URL("/login", request.url)) : NextResponse.next();
  return clerk(request, event);
}

export const config = {
  matcher: [
    // Everything except Next internals, static files (public/media holds the site's pictures and films) and the other apps served
    // under futels.com (/futels-education, /futels-ai, the farmer app at /futels-agriculture/app),
    // which run their own Clerk middleware or have no accounts. App files under /downloads DO run it: they
    // need a login (see src/app/downloads). /updates is for the apps' own Update button and needs none.
    "/((?!_next|media/|updates/|futels-education|futels-ai|futels-agriculture/app|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    // Segment prefetches for the other apps only (see above). Written out in full: Next reads
    // this config at build time and won't follow a shared constant.
    { source: "/futels-education", has: [{ type: "header", key: "next-router-segment-prefetch" }] },
    { source: "/futels-education/:path*", has: [{ type: "header", key: "next-router-segment-prefetch" }] },
    { source: "/futels-ai", has: [{ type: "header", key: "next-router-segment-prefetch" }] },
    { source: "/futels-ai/:path*", has: [{ type: "header", key: "next-router-segment-prefetch" }] },
  ],
};
