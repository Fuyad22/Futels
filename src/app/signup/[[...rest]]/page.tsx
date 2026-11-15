import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { FastLogin } from "@/components/auth/fast-login";
import { destinationOf } from "@/lib/auth/destination";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/signup",
  title: "Create your account",
  description: "Create a free Futels account: one login for every Futels app.",
});

export default async function SignupPage({ params, searchParams }: PageProps<"/signup/[[...rest]]">) {
  const { rest } = await params;
  if (rest?.length) redirect("/signup");
  return (
    <AuthShell>
      <FastLogin destination={destinationOf(await searchParams)} mode="signup" />
    </AuthShell>
  );
}
