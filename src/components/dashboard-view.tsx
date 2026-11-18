import Link from "next/link";
import { AppHeader } from "@/components/app-header";
import { ArrowRightIcon, CheckIcon, LockIcon, ShieldIcon } from "@/components/icons";
import { buttonVariants } from "@/components/ui/button";
import type { CurrentUser } from "@/lib/auth/session";
import { formatDate, formatTime } from "@/lib/format";
import { PROJECT_INQUIRY_HREF } from "@/lib/products";

// The signed-in home: the Futels apps a member can open, plus account details. Client
// approvals is hidden until it launches (APPROVALS_LIVE in lib/products.ts); its old dashboard
// is in git history (before app/dashboard/page.tsx stopped importing getApprovalRequests).
type App = { name: string; href: string; icon: string; status: string; summary: string };

// Separate apps under futels.com, so plain <a> links (not next/link). Icons are the products' own
// (public/icons/products), the same ones the home page, the Store and the Android apps wear.
const APPS: App[] = [
  { name: "Futels AI", href: "/futels-ai", icon: "futels-ai", status: "Early access", summary: "Chat, business writing, to-do lists from client feedback and exam questions, in Bangla and English." },
  { name: "Futels Education", href: "/futels-education", icon: "futels-education", status: "Early access", summary: "Free Bangla courses, and tools for schools and coaching centres." },
  { name: "Futels Agriculture", href: "/futels-agriculture", icon: "futels-agriculture", status: "Early access", summary: "A Bangla app for farmers: weather, rice diseases and crop prices." },
];

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "F";
}

const card = "rounded-[26px] bg-surface shadow-[0_1px_2px_rgba(20,20,30,0.04),0_18px_40px_-28px_rgba(20,20,30,0.28)]";

/** The dashboard for a signed-in member (app/dashboard/page.tsx loads the member and renders this). */
export function DashboardView({ user }: { user: CurrentUser }) {
  const firstName = user.name.split(" ")[0];
  const joined = user.createdAt.toISOString();

  return (
    <div className="min-h-screen">
      <AppHeader user={user} current="dashboard" />

      <main className="mx-auto flex max-w-[1120px] flex-col gap-10 px-5 py-8 sm:px-10 sm:py-12">
        {/* greeting: who is signed in, and whether the account is protected */}
        <section className="relative overflow-hidden rounded-[32px] bg-[#efece6] p-6 sm:p-10">
          <div aria-hidden="true" className="pointer-events-none absolute -top-32 -right-24 h-96 w-96 rounded-full bg-[radial-gradient(closest-side,rgba(201,122,34,0.14),transparent)]" />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-4 sm:gap-5">
              <span aria-hidden="true" className="flex h-14 w-14 flex-none items-center justify-center rounded-full bg-white font-display text-[19px] font-semibold text-ink shadow-[0_1px_2px_rgba(0,0,0,0.06)] sm:h-16 sm:w-16 sm:text-[21px]">
                {initials(user.name)}
              </span>
              <div className="min-w-0">
                <h1 className="font-display text-[1.9rem] leading-tight font-semibold tracking-tight sm:text-[2.3rem]">Hi, {firstName}</h1>
                <p className="mt-0.5 truncate text-[15px] text-muted">{user.email || "Your Futels account works across every Futels app."}</p>
              </div>
            </div>
            {user.mfaEnabled ? (
              <p className="inline-flex flex-none items-center gap-2 self-start rounded-full bg-white px-4 py-2 text-[14px] font-medium text-[#2f5d4b] sm:self-auto">
                <ShieldIcon className="h-4 w-4" /> Two-step login is on
              </p>
            ) : (
              <Link
                href="/dashboard/security"
                className="inline-flex flex-none items-center gap-2 self-start rounded-full bg-white px-4 py-2 text-[14px] font-medium text-[#7a4a10] transition hover:bg-[#fdf6ec] sm:self-auto"
              >
                <LockIcon className="h-4 w-4" /> Turn on two-step login <ArrowRightIcon className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </section>

        {/* the apps: big tiles, the whole tile opens the app */}
        <section aria-labelledby="apps-title">
          <div className="mb-4 flex items-end justify-between gap-4">
            <h2 id="apps-title" className="font-display text-[1.35rem] font-semibold tracking-tight">Your apps</h2>
            <p className="hidden text-[14px] text-muted sm:block">One account opens all of them</p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-3">
            {APPS.map((app) => (
              <li key={app.href}>
                {/* Phones: a compact row (icon, text, arrow). Computers: a tall tile. */}
                <a href={app.href} className={`group flex h-full items-start gap-4 p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_1px_2px_rgba(20,20,30,0.04),0_26px_50px_-28px_rgba(20,20,30,0.36)] active:scale-[0.99] sm:flex-col sm:items-stretch sm:gap-0 sm:p-6 ${card}`}>
                  <span className="flex flex-none items-start justify-between gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element -- a small static SVG */}
                    <img src={`/icons/products/${app.icon}.svg`} alt="" width={56} height={56} className="h-12 w-12 rounded-[14px] shadow-[0_0_0_1px_rgba(0,0,0,0.05),0_10px_22px_-12px_rgba(20,20,30,0.4)] sm:h-14 sm:w-14 sm:rounded-[15px]" />
                    <span className="hidden rounded-full bg-paper px-2.5 py-1 text-[12px] font-medium text-muted sm:inline">{app.status}</span>
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 sm:mt-5">
                      <span className="text-[17px] font-semibold">{app.name}</span>
                      <span className="rounded-full bg-paper px-2 py-0.5 text-[11.5px] font-medium text-muted sm:hidden">{app.status}</span>
                    </span>
                    <span className="mt-1 flex-1 text-[14px] leading-relaxed text-muted">{app.summary}</span>
                    <span className="mt-5 hidden items-center gap-1.5 text-[14px] font-semibold text-ink sm:inline-flex">
                      Open <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </span>
                  <ArrowRightIcon className="mt-1 h-4 w-4 flex-none text-muted sm:hidden" />
                </a>
              </li>
            ))}
          </ul>
        </section>

        <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          {/* the account */}
          <section aria-labelledby="account-title" className={`p-6 sm:p-8 ${card}`}>
            <div className="mb-2 flex items-center justify-between gap-4">
              <h2 id="account-title" className="font-display text-[1.2rem] font-semibold tracking-tight">Your account</h2>
              <Link href="/dashboard/security" className="text-[14px] font-semibold text-ink underline-offset-4 hover:underline">
                Manage
              </Link>
            </div>
            <dl className="divide-y divide-line text-[14.5px]">
              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3.5">
                <dt className="text-muted">Signed in as</dt>
                <dd className="font-medium break-all">{user.email || user.name}</dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3.5">
                <dt className="text-muted">Two-step login</dt>
                <dd className={`inline-flex items-center gap-1.5 font-medium ${user.mfaEnabled ? "text-[#2f5d4b]" : "text-[#7a4a10]"}`}>
                  {user.mfaEnabled && <CheckIcon className="h-4 w-4" />}
                  {user.mfaEnabled ? "On" : "Off"}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3.5">
                <dt className="text-muted">Member since</dt>
                <dd className="font-medium">{formatDate(joined)}, {formatTime(joined)}</dd>
              </div>
            </dl>
            {!user.mfaEnabled && (
              <div className="mt-4 flex flex-col gap-3 rounded-2xl bg-[#fdf6ec] p-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[14px] text-[#7a5a30]">
                  <span className="font-semibold text-[#7a4a10]">Protect your account.</span> Turn on two-step login so a stolen password isn&rsquo;t enough to get in.
                </p>
                <Link href="/dashboard/security" className={buttonVariants({ variant: "secondary", className: "flex-none" })}>Set it up</Link>
              </div>
            )}
          </section>

          {/* custom software */}
          <section aria-labelledby="build-title" className="relative flex flex-col overflow-hidden rounded-[26px] bg-[#151515] p-6 text-white sm:p-8">
            <div aria-hidden="true" className="pointer-events-none absolute -right-20 -bottom-24 h-72 w-72 rounded-full bg-[radial-gradient(closest-side,rgba(225,81,43,0.28),transparent)]" />
            {/* eslint-disable-next-line @next/next/no-img-element -- a small static SVG */}
            <img src="/icons/products/futels-developer.svg" alt="" width={48} height={48} className="relative rounded-[13px]" />
            <h2 id="build-title" className="relative mt-5 font-display text-[1.2rem] font-semibold tracking-tight">Need custom software?</h2>
            <p className="relative mt-1.5 flex-1 text-[14.5px] leading-relaxed text-white/70">
              Futels builds software tools made for how your business works: billing, stock, staff records, reports, or an AI tool of your own.
            </p>
            <a href={PROJECT_INQUIRY_HREF} className="relative mt-6 inline-flex h-11 items-center justify-center gap-2 self-start rounded-full bg-white px-5 text-[14.5px] font-semibold text-ink transition hover:bg-white/90">
              Start a project <ArrowRightIcon className="h-4 w-4" />
            </a>
          </section>
        </div>

        <p className="text-center text-[13.5px] text-muted">
          Questions? Write to <a href="mailto:support@futels.tech" className="font-semibold text-ink underline underline-offset-4">support@futels.tech</a>.
        </p>
      </main>
    </div>
  );
}
