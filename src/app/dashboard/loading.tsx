import { Wordmark } from "@/components/logo";

// Shown the moment a signed-in page is opened, while the server checks the login and reads the account:
// the header and soft outlines in the same places as the dashboard (components/dashboard-view.tsx), so the
// screen is never blank and nothing jumps when it arrives.
export default function Loading() {
  const bar = "animate-pulse rounded-lg bg-ink/[0.07]";
  const tile = "animate-pulse rounded-[26px] bg-surface shadow-[0_1px_2px_rgba(20,20,30,0.04)]";
  return (
    <div className="min-h-screen" role="status" aria-label="Loading">
      <header className="sticky top-0 z-10 border-b border-line bg-surface/90">
        <div className="mx-auto flex max-w-[1120px] items-center gap-x-6 px-5 py-3.5 sm:px-10">
          <Wordmark size={19} />
          <div className={`${bar} hidden h-7 w-44 sm:block`} />
          <div className="ml-auto h-7 w-7 animate-pulse rounded-full bg-ink/[0.1]" />
        </div>
      </header>
      <main className="mx-auto flex max-w-[1120px] flex-col gap-10 px-5 py-8 sm:px-10 sm:py-12">
        <div className="flex items-center gap-5 rounded-[32px] bg-[#efece6] p-6 sm:p-10">
          <div className="h-14 w-14 flex-none animate-pulse rounded-full bg-white sm:h-16 sm:w-16" />
          <div className="flex-1">
            <div className={`${bar} h-9 w-48`} />
            <div className={`${bar} mt-3 h-4 w-64 max-w-full`} />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className={`${tile} h-60`} />
          <div className={`${tile} h-60`} />
          <div className={`${tile} h-60`} />
        </div>
        <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <div className={`${tile} h-64`} />
          <div className="h-64 animate-pulse rounded-[26px] bg-ink/[0.85]" />
        </div>
      </main>
    </div>
  );
}
