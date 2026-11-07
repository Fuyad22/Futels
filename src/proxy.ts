import { clerkMiddleware } from "@clerk/nextjs/server";

// Clerk reads the session on every request. Each private page and action checks it
// itself with requireUser() (src/lib/auth/session.ts), which sends signed-out
// visitors to our own /login (not Clerk's hosted page) and back afterwards.
// English is the default everywhere: an address opens exactly as written, and the
// Bangla pages (/bn/…) open only from the বাংলা switch or a Bangla link.
export default clerkMiddleware({ signInUrl: "/login", signUpUrl: "/signup" });

export const config = {
  matcher: [
    // Everything except Next internals, static files and the other apps served
    // under futels.com (/futels-education, /futels-ai, /futels-agriculture),
    // which run their own Clerk middleware or have no accounts.
    "/((?!_next|futels-education|futels-ai|futels-agriculture|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|apk|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
