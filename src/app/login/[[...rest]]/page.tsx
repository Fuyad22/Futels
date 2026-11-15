import { redirect } from "next/navigation";
import { SignIn } from "@clerk/nextjs";
import { AuthShell } from "@/components/auth/auth-shell";
import { AuthSkeleton } from "@/components/auth/auth-skeleton";
import { FastLogin } from "@/components/auth/fast-login";
import { destinationOf } from "@/lib/auth/destination";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/login",
  title: "Log in",
  description: "Log in to your Futels account.",
});

// Our own sign-in form (Google, or a code sent by email), one login for every Futels app. It is plain HTML, so
// it is on screen straight away while Clerk loads. A protected page sends people here with ?redirect_url=;
// our own links may use ?next=/path. /login/classic is Clerk's ready-made card, kept as a fallback.
export default async function LoginPage({ params, searchParams }: PageProps<"/login/[[...rest]]">) {
  const { rest } = await params;
  const query = await searchParams;
  const destination = destinationOf(query);
  if (rest?.[0] === "classic") {
    return (
      <AuthShell>
        <AuthSkeleton fields={2} />
        <SignIn path="/login/classic" signUpUrl="/signup" fallbackRedirectUrl={destination} />
      </AuthShell>
    );
  }
  // Old Clerk step addresses (/login/factor-one and so on) just open the form.
  if (rest?.length) redirect("/login");
  return (
    <AuthShell>
      <FastLogin destination={destination} />
    </AuthShell>
  );
}
