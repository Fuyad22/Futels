import Link from "next/link";
import { AuthShell, Notice } from "@/components/auth/auth-shell";
import { ConfirmEmailForm } from "@/components/auth/forms";
import { PRIVATE_PAGE } from "@/lib/seo";

export const metadata = {
  title: "Confirm your email",
  robots: PRIVATE_PAGE,
};

// The emailed link opens this page instead of verifying straight away: email
// security scanners "click" links, and a one-click GET would use the link up.
export default async function ConfirmEmailPage({ searchParams }: PageProps<"/verify-email/confirm">) {
  const { token } = await searchParams;

  return (
    <AuthShell title="Confirm your email" subtitle="One click and your Futels account is ready.">
      {typeof token === "string" && token ? (
        <ConfirmEmailForm token={token} />
      ) : (
        <div className="flex flex-col gap-4">
          <Notice tone="error">This link is incomplete. Open the newest email from Futels and try again.</Notice>
          <Link href="/login" className="text-center text-[14px] font-semibold underline underline-offset-4">
            Go to log in
          </Link>
        </div>
      )}
    </AuthShell>
  );
}
