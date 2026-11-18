import { ClerkLoading } from "@clerk/nextjs";

/**
 * A grey outline of the sign-in card, shown the moment the page opens while Clerk's scripts load (like the
 * placeholders on LinkedIn). Clerk swaps it for the real form. Pure CSS, so it adds nothing to download.
 */
export function AuthSkeleton({ fields = 2 }: { fields?: number }) {
  const bar = "animate-pulse rounded-lg bg-ink/[0.07]";
  return (
    <ClerkLoading>
      <div
        role="status"
        aria-label="Loading"
        className="auth-skel w-full max-w-[26rem] rounded-[28px] bg-white p-8 sm:p-10 shadow-[0_1px_2px_rgba(20,20,30,0.04),0_28px_56px_-30px_rgba(20,20,30,0.3)]"
      >
        <div className={`${bar} mx-auto h-6 w-40`} />
        <div className={`${bar} mx-auto mt-3 h-4 w-56`} />
        <div className={`${bar} mt-7 h-10 w-full`} />
        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-line" />
          <div className={`${bar} h-3 w-6`} />
          <div className="h-px flex-1 bg-line" />
        </div>
        {Array.from({ length: fields }).map((_, i) => (
          <div key={i} className="mb-4">
            <div className={`${bar} mb-2 h-3.5 w-24`} />
            <div className={`${bar} h-10 w-full`} />
          </div>
        ))}
        <div className="mt-6 h-10 w-full animate-pulse rounded-lg bg-ink/[0.18]" />
      </div>
    </ClerkLoading>
  );
}
