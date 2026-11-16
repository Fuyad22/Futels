import { ClerkLoading, UserProfile } from "@clerk/nextjs";
import { AppHeader } from "@/components/app-header";
import { forgetCurrentUser, requireUser } from "@/lib/auth/session";
import { PRIVATE_PAGE } from "@/lib/seo";

export const metadata = {
  title: "Account and security",
  robots: PRIVATE_PAGE,
};

// Clerk's account screen: name, email and phone, password, two-step login, signed-in
// devices, connected Google account, and deleting the account (which also deletes
// the person's approval requests, through the webhook in api/webhooks/clerk).
export default async function SecurityPage() {
  const user = await requireUser();
  // Two-step login can change on this page: the dashboard reads the account fresh afterwards.
  forgetCurrentUser(user.id);
  return (
    <div className="min-h-screen">
      <AppHeader user={user} current="security" />
      <main className="mx-auto flex max-w-[1120px] justify-center px-4 py-8 sm:px-10 sm:py-12">
        {/* Clerk's account screen arrives after the page: a grey outline holds its place until then. */}
        <ClerkLoading>
          <div role="status" aria-label="Loading" className="h-[34rem] w-full max-w-[55rem] animate-pulse rounded-2xl border border-line bg-surface" />
        </ClerkLoading>
        <UserProfile path="/dashboard/security" />
      </main>
    </div>
  );
}
