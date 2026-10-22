import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountsUnavailable, AuthShell, Notice } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/forms";
import { getCurrentUser, safeNext } from "@/lib/auth/session";
import { accountsStatus } from "@/lib/auth/store";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/login",
  title: "Log in",
  description: "Log in to your Futels account.",
});

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = safeNext(params.next, "");
  if (await getCurrentUser()) redirect(next || "/dashboard");

  return (
    <AuthShell
      title="Log in"
      subtitle="Welcome back to Futels."
      footer={
        <>
          New to Futels?{" "}
          <Link href="/signup" className="font-semibold text-ink underline underline-offset-4">
            Create an account
          </Link>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {params.verified === "1" && <Notice>Email confirmed. Log in to continue.</Notice>}
        {params.reset === "1" && <Notice>Password changed. Log in with your new password.</Notice>}
        {params.email === "changed" && <Notice>Email changed. Log in with your new address.</Notice>}
        {params.deleted === "1" && <Notice tone="info">Your account was deleted. Thanks for trying Futels.</Notice>}
        {accountsStatus().available ? <LoginForm next={next} /> : <AccountsUnavailable />}
      </div>
    </AuthShell>
  );
}
