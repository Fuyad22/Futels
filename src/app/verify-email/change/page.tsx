import Link from "next/link";
import { AuthShell, Notice } from "@/components/auth/auth-shell";
import { ConfirmEmailChangeForm } from "@/components/auth/forms";

export const metadata = {
  title: "Confirm your new email",
  robots: { index: false, follow: false },
};

// Confirmed with a button, not on page load, so email scanners can't use the link up.
export default async function ConfirmEmailChangePage({ searchParams }: PageProps<"/verify-email/change">) {
  const { token } = await searchParams;

  return (
    <AuthShell title="Confirm your new email" subtitle="One click and this becomes the email for your Futels account.">
      {typeof token === "string" && token ? (
        <ConfirmEmailChangeForm token={token} />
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
