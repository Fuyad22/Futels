import Link from "next/link";
import { AuthShell, Notice } from "@/components/auth/auth-shell";
import { ResetPasswordForm } from "@/components/auth/forms";
import { sha256 } from "@/lib/auth/crypto";
import { accountsStatus, peekEmailToken } from "@/lib/auth/store";

export const metadata = {
  title: "Choose a new password",
  robots: { index: false, follow: false },
};

// Opening the link doesn't use it up (email scanners open links too); only
// submitting a new password does.
export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  const { token } = await searchParams;
  const valid =
    typeof token === "string" &&
    token.length > 0 &&
    accountsStatus().available &&
    (await peekEmailToken(sha256(token), "reset-password")) !== null;

  return (
    <AuthShell title="Choose a new password" subtitle="Pick something you don't use anywhere else.">
      {valid ? (
        <ResetPasswordForm token={token} />
      ) : (
        <div className="flex flex-col gap-4">
          <Notice tone="error">This reset link has expired or was already used. Links work once, for 1 hour.</Notice>
          <Link href="/forgot-password" className="text-center text-[14px] font-semibold underline underline-offset-4">
            Send a new link
          </Link>
        </div>
      )}
    </AuthShell>
  );
}
