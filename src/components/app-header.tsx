import Link from "next/link";
import { Wordmark } from "@/components/logo";
import { PlusIcon } from "@/components/icons";
import { buttonVariants } from "@/components/ui/button";
import { logoutAction } from "@/lib/auth/actions";
import type { CurrentUser } from "@/lib/auth/session";
import { cn } from "@/lib/cn";

const LINKS = [
  { href: "/dashboard", label: "Dashboard", key: "dashboard" },
  { href: "/approvals", label: "Approvals", key: "approvals" },
  { href: "/dashboard/security", label: "Security", key: "security" },
] as const;

export type AppSection = (typeof LINKS)[number]["key"] | "new";

/** Header for signed-in pages: logo, section links, new request, account initial, log out. */
export function AppHeader({ user, current }: { user: CurrentUser; current: AppSection }) {
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-surface/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1120px] flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3.5 sm:px-10">
        <Link href="/dashboard" className="flex items-center transition-opacity hover:opacity-80" aria-label="Futels dashboard">
          <Wordmark size={19} />
        </Link>
        <nav aria-label="Account" className="order-3 -mx-1 flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto">
          {LINKS.map((link) => (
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
          <Link href="/new" className={buttonVariants({ variant: "primary", className: "!px-4" })}>
            <PlusIcon className="h-[15px] w-[15px]" />
            <span className="hidden sm:inline">New request</span>
          </Link>
          <div
            title={user.email}
            className="flex h-[34px] w-[34px] flex-none items-center justify-center rounded-full bg-[#EFE3D3] font-display text-[13px] font-bold text-[#8a5416] shadow-sm ring-1 ring-black/5"
          >
            {user.name.trim().charAt(0).toUpperCase() || "?"}
          </div>
          <form action={logoutAction}>
            <button type="submit" className={buttonVariants({ variant: "ghost" })}>
              Log out
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
