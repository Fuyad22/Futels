import { Wordmark } from "@/components/logo";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/ui/submit-button";
import { loginAction } from "@/lib/auth-actions";

export const metadata = {
  title: "Log in — Futels",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const next = params.next && params.next.startsWith("/") ? params.next : "/approvals";
  const hasError = params.error === "1";

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper px-6">
      <div className="w-full max-w-[380px]">
        <div className="mb-8 flex justify-center">
          <Wordmark size={22} />
        </div>
        <form
          action={loginAction}
          className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-8 shadow-sm"
        >
          <input type="hidden" name="next" value={next} />
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              name="password"
              type="password"
              placeholder="••••••••"
              required
              autoFocus
            />
          </div>
          {hasError && (
            <p className="text-[13px] font-medium text-[#b8390c]">
              That password isn&rsquo;t right. Try again.
            </p>
          )}
          <SubmitButton pendingLabel="Signing in…">Sign in</SubmitButton>
        </form>
      </div>
    </div>
  );
}
