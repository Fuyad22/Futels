import Link from "next/link";
import type { ReactNode } from "react";
import { Wordmark } from "@/components/logo";

/** Centred page for Clerk's sign-in and sign-up cards, with the Futels logo above. */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-paper px-4 py-12">
      <Link href="/" className="mb-8 flex justify-center transition-opacity hover:opacity-80" aria-label="Futels home">
        <Wordmark size={22} />
      </Link>
      {children}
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
