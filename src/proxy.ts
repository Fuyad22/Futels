import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Optimistic check only: no session cookie, no entry. The cookie is validated
// against the database in each page/action (src/lib/auth/session.ts).
const SESSION_COOKIE = "futels_session";

export const config = {
  matcher: ["/dashboard/:path*", "/approvals/:path*", "/new/:path*", "/verify-email"],
};

export function proxy(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next();

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("next", request.nextUrl.pathname);
  return NextResponse.redirect(loginUrl);
}
