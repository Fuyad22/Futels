import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { MfaLoginForm } from "@/components/auth/forms";
import { readPendingMfa } from "@/lib/auth/session";
import { PRIVATE_PAGE } from "@/lib/seo";

export const metadata = {
  title: "Two-factor check",
  robots: PRIVATE_PAGE,
};

export default async function MfaLoginPage() {
  if (!(await readPendingMfa())) redirect("/login");

  return (
    <AuthShell
      title="Two-factor check"
      subtitle="Open your authenticator app and enter the code for Futels."
      footer={
        <Link href="/login" className="font-semibold text-ink underline underline-offset-4">
          Start over
        </Link>
      }
    >
      <MfaLoginForm />
    </AuthShell>
  );
}
