import Link from "next/link";
import { AccountsUnavailable, AuthShell } from "@/components/auth/auth-shell";
import { ForgotPasswordForm } from "@/components/auth/forms";
import { accountsStatus } from "@/lib/auth/store";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/forgot-password",
  title: "Reset your password",
  description: "Get a link to choose a new password for your Futels account.",
});

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter the email you signed up with and we'll send you a link to choose a new password."
      footer={
        <>
          Remembered it?{" "}
          <Link href="/login" className="font-semibold text-ink underline underline-offset-4">
            Log in
          </Link>
        </>
      }
    >
      {accountsStatus().available ? <ForgotPasswordForm /> : <AccountsUnavailable />}
    </AuthShell>
  );
}
