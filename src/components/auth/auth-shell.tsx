import Link from "next/link";
import type { ReactNode } from "react";
import { Wordmark } from "@/components/logo";

/** Centered card used by the log in, sign up, two-factor and verification screens. */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-paper px-5 py-12">
      <div className="w-full max-w-[400px]">
        <Link href="/" className="mb-8 flex justify-center transition-opacity hover:opacity-80" aria-label="Futels home">
          <Wordmark size={22} />
        </Link>
        <div className="rounded-2xl border border-line bg-surface p-7 shadow-sm sm:p-8">
          <h1 className="font-display text-[1.45rem] font-semibold tracking-tight">{title}</h1>
          {subtitle && <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
        {/* a div, not a p: some footers contain a form (e.g. "Log out") */}
        {footer && <div className="mt-6 text-center text-[14px] text-muted">{footer}</div>}
      </div>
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

export function AccountsUnavailable() {
  return (
    <Notice tone="info">
      Accounts aren&rsquo;t open yet. Leave your email on the{" "}
      <Link href="/#contact" className="font-semibold underline underline-offset-2">homepage</Link> and we&rsquo;ll let you know.
    </Notice>
  );
}
