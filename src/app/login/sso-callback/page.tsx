import { SsoCallback } from "@/components/auth/sso-callback";
import { safeNext } from "@/lib/auth/session";

export const metadata = { title: "Signing in", robots: { index: false, follow: false } };

// Where Google sends people back to after they choose an account.
export default async function SsoCallbackPage({ searchParams }: PageProps<"/login/sso-callback">) {
  const { next } = await searchParams;
  return <SsoCallback destination={safeNext(next)} />;
}
