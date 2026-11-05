import Link from "next/link";
import { Wordmark } from "@/components/logo";
import { PlusIcon } from "@/components/icons";
import { buttonVariants } from "@/components/ui/button";
import { UserButton } from "@clerk/nextjs";
import type { CurrentUser } from "@/lib/auth/session";
import { cn } from "@/lib/cn";
import { APPROVALS_LIVE } from "@/lib/products";

const LINKS = [
  { href: "/dashboard", label: "Dashboard", key: "dashboard" },
  { href: "/approvals", label: "Approvals", key: "approvals" },
  { href: "/dashboard/security", label: "Security", key: "security" },
] as const;

export type AppSection = (typeof LINKS)[number]["key"] | "new";

/** Header for signed-in pages: logo, section links, new request (when approvals is live), and the account menu (Clerk). */
export function AppHeader({ user, current }: { user: CurrentUser; current: AppSection }) {
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-surface/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1120px] flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3.5 sm:px-10">
        <Link href="/dashboard" className="flex items-center transition-opacity hover:opacity-80" aria-label="Futels dashboard">
          <Wordmark size={19} />
        </Link>
        <nav aria-label="Account" className="order-3 -mx-1 flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto">
          {LINKS.filter((link) => APPROVALS_LIVE || link.key !== "approvals").map((link) => (
            <Link
              key={link.key}
              href={link.href}
              aria-current={current === link.key ? "page" : undefined}
              className={cn(
                "rounded-full px-3 py-1.5 text-[14px] whitespace-nowrap transition-colors",
                current === link.key ? "bg-paper font-semibold text-ink" : "text-muted hover:text-ink"
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          {APPROVALS_LIVE && (
            <Link href="/new" className={buttonVariants({ variant: "primary", className: "!px-4" })}>
              <PlusIcon className="h-[15px] w-[15px]" />
              <span className="hidden sm:inline">New request</span>
            </Link>
          )}
          <span className="sr-only">Signed in as {user.email || user.name}</span>
          <UserButton userProfileUrl="/dashboard/security" afterSwitchSessionUrl="/dashboard" />
        </div>
      </div>
    </header>
  );
}
