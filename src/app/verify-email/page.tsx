import Link from "next/link";
import { AuthShell, Notice } from "@/components/auth/auth-shell";
import { ResendVerificationForm } from "@/components/auth/forms";
import { logoutAction } from "@/lib/auth/actions";
import { requireUser } from "@/lib/auth/session";
import { PRIVATE_PAGE } from "@/lib/seo";

export const metadata = {
  title: "Confirm your email",
  robots: PRIVATE_PAGE,
};

export default async function VerifyEmailPage() {
  const user = await requireUser({ verified: false });

  if (user.emailVerified) {
    return (
      <AuthShell title="Email confirmed" subtitle={<>Your address <b className="text-ink">{user.email}</b> is verified.</>}>
        <Link href="/dashboard" className="flex w-full justify-center rounded-full bg-brass py-3 text-sm font-semibold text-brass-ink">
          Go to your dashboard
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Check your inbox"
      subtitle={
        <>
          We sent a confirmation link to <b className="text-ink">{user.email}</b>. Open it to finish setting up your
          account.
        </>
      }
      footer={
        <form action={logoutAction} className="inline">
          Wrong email?{" "}
          <button type="submit" className="font-semibold text-ink underline underline-offset-4">
            Log out and sign up again
          </button>
        </form>
      }
    >
      <div className="flex flex-col gap-4">
        <Notice tone="info">The link expires in 24 hours. Can&rsquo;t find it? Check your spam or promotions folder.</Notice>
        <ResendVerificationForm />
      </div>
    </AuthShell>
  );
}
