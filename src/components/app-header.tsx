import Link from "next/link";
import { Wordmark } from "@/components/logo";
import { PlusIcon } from "@/components/icons";
import { buttonVariants } from "@/components/ui/button";
import { ClerkLoading, UserButton } from "@clerk/nextjs";
import { isAdmin } from "@/lib/admin";
import type { CurrentUser } from "@/lib/auth/session";
import { cn } from "@/lib/cn";
import { APPROVALS_LIVE } from "@/lib/products";

const LINKS = [
  { href: "/dashboard", label: "Dashboard", key: "dashboard" },
  { href: "/approvals", label: "Approvals", key: "approvals" },
  { href: "/dashboard/security", label: "Security", key: "security" },
  { href: "/admin/news", label: "News admin", key: "admin" },
  { href: "/admin/security", label: "Website watch", key: "watch" },
  { href: "/admin/api", label: "API keys", key: "api" },
] as const;

export type AppSection = (typeof LINKS)[number]["key"] | "new";

/** Header for signed-in pages: logo, section links (News admin and Website watch for admins only, see lib/admin.ts), new request (when
 * approvals is live), and the account menu (Clerk). */
export function AppHeader({ user, current }: { user: CurrentUser; current: AppSection }) {
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-surface/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1120px] flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3.5 sm:px-10">
        <Link href="/" className="flex items-center transition-opacity hover:opacity-80" aria-label="Futels home">
          <Wordmark size={19} />
        </Link>
        <nav aria-label="Account" className="order-3 -mx-1 flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto">
          {LINKS.filter((link) => (APPROVALS_LIVE || link.key !== "approvals") && ((link.key !== "admin" && link.key !== "watch" && link.key !== "api") || isAdmin(user))).map((link) => (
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
          {/* The account menu is Clerk's and arrives a moment after the page: until then the person's initial holds its place. */}
          <span className="flex h-7 w-7 flex-none items-center justify-center">
            <ClerkLoading>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-[13px] font-semibold text-white" aria-hidden="true">
                {(user.name || user.email || "F").trim().charAt(0).toUpperCase()}
              </span>
            </ClerkLoading>
            <UserButton userProfileUrl="/dashboard/security" afterSwitchSessionUrl="/dashboard" />
          </span>
        </div>
      </div>
    </header>
  );
}
