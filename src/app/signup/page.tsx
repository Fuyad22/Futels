import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountsUnavailable, AuthShell } from "@/components/auth/auth-shell";
import { SignupForm } from "@/components/auth/forms";
import { getCurrentUser } from "@/lib/auth/session";
import { accountsStatus } from "@/lib/auth/store";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/signup",
  title: "Create your account",
  description: "Create a Futels account: send work, get one round of notes, get approved. Free while we're in beta.",
});

export default async function SignupPage() {
  if (await getCurrentUser()) redirect("/dashboard");

  return (
    <AuthShell
      title="Create your account"
      subtitle="Send work, get one round of notes, get approved. Free while we're in beta."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-ink underline underline-offset-4">
            Log in
          </Link>
        </>
      }
    >
      {accountsStatus().available ? <SignupForm /> : <AccountsUnavailable />}
    </AuthShell>
  );
}
