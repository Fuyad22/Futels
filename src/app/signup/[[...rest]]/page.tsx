import { SignUp } from "@clerk/nextjs";
import { AuthSkeleton } from "@/components/auth/auth-skeleton";
import { AuthShell } from "@/components/auth/auth-shell";
import { safeNext } from "@/lib/auth/session";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/signup",
  title: "Create your account",
  description: "Create a free Futels account: one login for every Futels app.",
});

export default async function SignupPage({ searchParams }: PageProps<"/signup/[[...rest]]">) {
  const { next } = await searchParams;
  return (
    <AuthShell>
      <AuthSkeleton fields={3} />
      <SignUp path="/signup" signInUrl="/login" fallbackRedirectUrl={safeNext(next)} />
    </AuthShell>
  );
}
