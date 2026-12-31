import { Link } from "@/components/link";
import type { ReactNode } from "react";
import { Wordmark } from "@/components/logo";

/** The Futels apps one account opens (the same icons as the home page and the Store). */
const APPS = [
  { icon: "futels-ai", name: "Futels AI" },
  { icon: "futels-education", name: "Futels Education" },
  { icon: "futels-agriculture", name: "Futels Agriculture" },
];

const FACTS = [
  "Sign in with Google, or with a code sent to your email",
  "Add two-step login for extra safety",
  "Futels never sees your password",
];

function Check() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true" className="mt-0.5 flex-none text-[#3f6f5c]">
      <circle cx="10" cy="10" r="9" fill="currentColor" opacity="0.14" />
      <path d="m6.4 10.2 2.4 2.4 4.8-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function AppIcons({ size }: { size: number }) {
  return (
    <ul className="flex items-center gap-3" aria-label="Futels apps">
      {APPS.map((app) => (
        <li key={app.icon}>
          {/* eslint-disable-next-line @next/next/no-img-element -- small static SVG icons */}
          <img
            src={`/icons/products/${app.icon}.svg`}
            alt={app.name}
            width={size}
            height={size}
            className="rounded-[26%] shadow-[0_0_0_1px_rgba(0,0,0,0.05),0_10px_22px_-12px_rgba(20,20,30,0.45)]"
          />
        </li>
      ))}
    </ul>
  );
}

/**
 * The sign-in and sign-up pages. Computers: a soft panel on the left says what a Futels account is for (one
 * account, every app), the form sits on the right. Phones: the logo, the form, then the app icons. The links to
 * the policies and help sit at the bottom, like the big sign-in pages.
 */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <div className="mx-auto flex w-full max-w-[1080px] flex-1 items-center px-4 py-10 sm:px-8 lg:py-16">
        <div className="grid w-full items-center gap-10 lg:grid-cols-[1fr_minmax(0,26rem)] lg:gap-16">
          {/* the "what is this account" panel: computers only */}
          <section className="relative hidden overflow-hidden rounded-[34px] bg-[#efece6] p-12 lg:block" aria-label="About your Futels account">
            <div aria-hidden="true" className="pointer-events-none absolute -top-36 -right-28 h-[30rem] w-[30rem] rounded-full bg-[radial-gradient(closest-side,rgba(201,122,34,0.14),transparent)]" />
            <div className="relative">
              <Link href="/" className="inline-flex transition-opacity hover:opacity-80" aria-label="Futels home">
                <Wordmark size={24} />
              </Link>
              <h2 className="mt-14 max-w-[13em] font-display text-[2.4rem] leading-[1.12] font-semibold tracking-[-0.02em] text-ink">
                One account for every Futels app.
              </h2>
              <p className="mt-4 max-w-[30em] text-[16px] leading-relaxed text-muted">
                Sign in once and use Futels AI, Futels Education and Futels Agriculture with the same account.
              </p>
              <div className="mt-9">
                <AppIcons size={60} />
              </div>
              <ul className="mt-10 flex flex-col gap-3 text-[15px] text-ink">
                {FACTS.map((fact) => (
                  <li key={fact} className="flex gap-3">
                    <Check />
                    {fact}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* the form */}
          <div className="flex w-full flex-col items-center">
            <Link href="/" className="mb-8 flex justify-center transition-opacity hover:opacity-80 lg:hidden" aria-label="Futels home">
              <Wordmark size={24} />
            </Link>
            {children}
            <div className="mt-8 flex flex-col items-center gap-3 lg:hidden">
              <AppIcons size={40} />
              <p className="text-center text-[13px] text-muted">One account for Futels AI, Education and Agriculture</p>
            </div>
          </div>
        </div>
      </div>

      <footer className="mx-auto flex w-full max-w-[1080px] flex-wrap items-center justify-center gap-x-6 gap-y-2 px-4 pb-8 text-[13px] text-muted sm:justify-end sm:px-8">
        <Link href="/en/privacy" className="hover:text-ink">Privacy</Link>
        <Link href="/en/terms" className="hover:text-ink">Terms</Link>
        <a href="mailto:support@futels.tech" className="hover:text-ink">Help</a>
        <span>© {new Date().getFullYear()} Futels Technology</span>
      </footer>
    </div>
  );
}

export function Notice({ tone = "success", children }: { tone?: "success" | "error" | "info"; children: ReactNode }) {
  const styles = {
    success: "border-sage-bg bg-sage-bg/50 text-sage-text",
    error: "border-[#f3c9bb] bg-[#fdf1ec] text-[#a5320f]",
    info: "border-line bg-paper text-ink",
  }[tone];
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`rounded-xl border px-3.5 py-2.5 text-[13.5px] leading-relaxed ${styles}`}>
      {children}
    </p>
  );
}
