import "server-only";
import { safeNext } from "@/lib/auth/session";

/** Where to open after login: ?next=/path, or Clerk's ?redirect_url= (a path, or an address on this site). */
export function destinationOf(params: Record<string, string | string[] | undefined>): string {
  const pick = (k: string) => (typeof params[k] === "string" ? (params[k] as string) : undefined);
  const redirect = pick("redirect_url");
  if (redirect) {
    try {
      const u = new URL(redirect, "https://www.futels.com");
      if (u.hostname === "www.futels.com" || u.hostname === "futels.com") return safeNext(u.pathname + u.search);
    } catch {
      // not a usable address: fall through to ?next= or the dashboard
    }
  }
  return safeNext(pick("next"));
}
