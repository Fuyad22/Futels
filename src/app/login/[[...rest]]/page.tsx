import { SignIn } from "@clerk/nextjs";
import { AuthSkeleton } from "@/components/auth/auth-skeleton";
import { AuthShell } from "@/components/auth/auth-shell";
import { safeNext } from "@/lib/auth/session";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/login",
  title: "Log in",
  description: "Log in to your Futels account.",
});

// Clerk's sign-in, one login for every Futels app. A protected page sends people here
// with ?redirect_url= (handled by Clerk); our own links may use ?next=/path.
export default async function LoginPage({ searchParams }: PageProps<"/login/[[...rest]]">) {
  const { next } = await searchParams;
  return (
    <AuthShell>
      <AuthSkeleton fields={2} />
      <SignIn path="/login" signUpUrl="/signup" fallbackRedirectUrl={safeNext(next)} />
    </AuthShell>
  );
}
