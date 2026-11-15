import { AuthShell } from "@/components/auth/auth-shell";
import { FastLogin } from "@/components/auth/fast-login";
import { safeNext } from "@/lib/auth/session";

export const metadata = { title: "Log in", robots: { index: false, follow: false } };

/** The destination after login: ?next=/path or Clerk's ?redirect_url= (a path, or an address on this site). */
function destinationOf(params: Record<string, string | string[] | undefined>) {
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

// A test version of the login: the form is plain HTML and shows straight away. /login stays Clerk's own card.
export default async function FastLoginPage({ searchParams }: PageProps<"/fast-login">) {
  return (
    <AuthShell>
      <FastLogin destination={destinationOf(await searchParams)} />
    </AuthShell>
  );
}
