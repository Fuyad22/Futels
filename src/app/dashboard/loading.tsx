import { Wordmark } from "@/components/logo";

// Shown the moment a signed-in page is opened, while the server checks the login and reads the account:
// the header and grey outlines of the cards, so the screen is never blank.
export default function Loading() {
  const bar = "animate-pulse rounded-lg bg-ink/[0.07]";
  return (
    <div className="min-h-screen" role="status" aria-label="Loading">
      <header className="sticky top-0 z-10 border-b border-line bg-surface/90">
        <div className="mx-auto flex max-w-[1120px] items-center gap-x-6 px-5 py-3.5 sm:px-10">
          <Wordmark size={19} />
          <div className={`${bar} hidden h-7 w-44 sm:block`} />
          <div className="ml-auto h-7 w-7 animate-pulse rounded-full bg-ink/[0.1]" />
        </div>
      </header>
      <main className="mx-auto flex max-w-[1120px] flex-col gap-8 px-5 py-10 sm:px-10">
        <div>
          <div className={`${bar} h-9 w-48`} />
          <div className={`${bar} mt-3 h-4 w-72 max-w-full`} />
        </div>
        <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <div className="h-72 animate-pulse rounded-2xl border border-line bg-surface" />
          <div className="h-72 animate-pulse rounded-2xl border border-line bg-surface" />
        </div>
      </main>
    </div>
  );
}
