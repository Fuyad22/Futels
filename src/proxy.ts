import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse, type NextRequest } from "next/server";
import { LANG_COOKIE, hasBangla, href } from "./lib/i18n-paths";

const ONE_YEAR = 60 * 60 * 24 * 365;

// The visitor's language, remembered in a cookie (see /privacy). Reading a Bangla page
// (/bn/…) chooses Bangla; links back to English carry ?lang=en, which chooses English.
// With Bangla chosen, an English address (a bookmark, a shared link) opens its Bangla page.
// Search engines send no cookie, so they always see each address as it is.
function language(req: NextRequest): NextResponse | undefined {
  if (req.method !== "GET") return;
  const { pathname, searchParams } = req.nextUrl;
  const choice = req.cookies.get(LANG_COOKIE)?.value;
  const remember = (res: NextResponse, lang: "en" | "bn") => {
    if (choice !== lang) res.cookies.set(LANG_COOKIE, lang, { path: "/", maxAge: ONE_YEAR, sameSite: "lax" });
    return res;
  };

  if (searchParams.get("lang") === "en") {
    const url = req.nextUrl.clone();
    url.searchParams.delete("lang");
    return remember(NextResponse.redirect(url), "en");
  }
  if (pathname === "/bn" || pathname.startsWith("/bn/")) {
    return choice === "bn" ? undefined : remember(NextResponse.next(), "bn");
  }
  if (choice === "bn" && hasBangla(pathname)) {
    const url = req.nextUrl.clone();
    url.pathname = href("bn", pathname);
    return NextResponse.redirect(url);
  }
}

// Clerk reads the session on every request. Each private page and action checks it
// itself with requireUser() (src/lib/auth/session.ts), which sends signed-out
// visitors to our own /login (not Clerk's hosted page) and back afterwards.
export default clerkMiddleware((_auth, req) => language(req), { signInUrl: "/login", signUpUrl: "/signup" });

export const config = {
  matcher: [
    // Everything except Next internals, static files and the other apps served
    // under futels.com (/futels-education, /futels-ai, /futels-agriculture),
    // which run their own Clerk middleware or have no accounts.
    "/((?!_next|futels-education|futels-ai|futels-agriculture|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|apk|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
