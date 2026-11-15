import type { ComponentType, SVGProps } from "react";
import Link from "next/link";
import { AppHeader } from "@/components/app-header";
import { ArrowRightIcon, CapIcon, CodeIcon, LeafIcon, SparkleIcon } from "@/components/icons";
import { buttonVariants } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { formatDate, formatTime } from "@/lib/format";
import { PROJECT_INQUIRY_HREF } from "@/lib/products";
import { PRIVATE_PAGE } from "@/lib/seo";

export const metadata = {
  title: "Dashboard",
  robots: PRIVATE_PAGE,
};

// The signed-in home: the Futels apps a member can open, plus account details. Client
// approvals is hidden until it launches (APPROVALS_LIVE in lib/products.ts); its old dashboard
// is in git history (before this file stopped importing getApprovalRequests).
type App = { name: string; href: string; status: string; summary: string; Icon: ComponentType<SVGProps<SVGSVGElement>>; tint: string };

// Separate apps under futels.com, so plain <a> links (not next/link).
const APPS: App[] = [
  { name: "Futels AI", href: "/futels-ai", status: "Early access", summary: "Chat, business writing, to-do lists from client feedback and exam questions, in Bangla and English.", Icon: SparkleIcon, tint: "bg-[#fbe5dd] text-[#b8401f]" },
  { name: "Futels Education", href: "/futels-education", status: "Early access", summary: "Free Bangla courses, and tools for schools and coaching centres.", Icon: CapIcon, tint: "bg-[#f6e7d3] text-[#8a5416]" },
  { name: "Futels Agriculture", href: "/futels-agriculture", status: "Early access", summary: "A Bangla app for farmers: weather, rice diseases and crop prices.", Icon: LeafIcon, tint: "bg-[#e1ebe5] text-[#3f5a4e]" },
];

export default async function DashboardPage() {
  const user = await requireUser();
  const firstName = user.name.split(" ")[0];

  return (
    <div className="min-h-screen">
      <AppHeader user={user} current="dashboard" />

      <main className="mx-auto flex max-w-[1120px] flex-col gap-8 px-5 py-10 sm:px-10">
        <div>
          <h1 className="font-display text-[2rem] font-semibold tracking-tight">Hi, {firstName}</h1>
          <p className="mt-1 text-[15px] text-muted">Your Futels account works across every Futels app.</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <div className="flex flex-col gap-6">
            <section aria-labelledby="apps-title" className="rounded-2xl border border-line bg-surface p-6 shadow-sm">
              <h2 id="apps-title" className="mb-4 font-display text-[1.15rem] font-semibold">Your apps</h2>
              <ul className="flex flex-col divide-y divide-line">
                {APPS.map(({ name, href, status, summary, Icon, tint }) => (
                  <li key={href}>
                    <a href={href} className="group flex items-center gap-4 py-3.5 hover:opacity-90">
                      <span className={`flex h-11 w-11 flex-none items-center justify-center rounded-xl ${tint}`}>
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="text-[15px] font-semibold">{name}</span>
                          <span className="rounded-full bg-paper px-2 py-0.5 text-[11.5px] font-medium text-muted">{status}</span>
                        </span>
                        <span className="mt-0.5 block text-[13.5px] text-muted">{summary}</span>
                      </span>
                      <ArrowRightIcon className="h-4 w-4 flex-none text-muted transition-transform group-hover:translate-x-0.5" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>

            <section aria-labelledby="build-title" className="flex flex-col items-start gap-3 rounded-2xl border border-line bg-surface p-6 shadow-sm sm:flex-row sm:items-center">
              <span className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-paper text-ink">
                <CodeIcon className="h-5 w-5" />
              </span>
              <div className="flex-1">
                <h2 id="build-title" className="font-display text-[1.05rem] font-semibold">Need custom software?</h2>
                <p className="mt-0.5 text-[13.5px] text-muted">Futels builds software tools made for how your business works.</p>
              </div>
              <a href={PROJECT_INQUIRY_HREF} className={buttonVariants({ variant: "secondary" })}>Start a project</a>
            </section>
          </div>

          <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-6 shadow-sm">
            <h2 className="font-display text-[1.15rem] font-semibold">Your account</h2>
            <dl className="flex flex-col gap-3 text-[14px]">
              <div>
                <dt className="text-muted">Signed in as</dt>
                <dd className="mt-0.5 font-semibold break-all">{user.email || user.name}</dd>
              </div>
              <div>
                <dt className="text-muted">Two-step login</dt>
                <dd className="mt-0.5 font-semibold">{user.mfaEnabled ? "On" : "Off"}</dd>
              </div>
              <div>
                <dt className="text-muted">Member since</dt>
                <dd className="mt-0.5 font-semibold">
                  {formatDate(user.createdAt.toISOString())}, {formatTime(user.createdAt.toISOString())}
                </dd>
              </div>
            </dl>
            {!user.mfaEnabled && (
              <div className="rounded-xl border border-[#f0d9b8] bg-[#fdf6ec] p-4 text-[13.5px]">
                <p className="font-semibold text-[#7a4a10]">Protect your account</p>
                <p className="mt-1 text-[#7a5a30]">
                  Turn on two-step login so a stolen password isn&rsquo;t enough to get in.
                </p>
                <Link href="/dashboard/security" className="mt-2 inline-block font-semibold text-[#7a4a10] underline underline-offset-4">
                  Set it up
                </Link>
              </div>
            )}
            <Link href="/dashboard/payments" className="text-[14px] font-semibold underline underline-offset-4">
              Your payments
            </Link>
            <p className="mt-auto text-[13px] text-muted">
              Questions? Write to <a href="mailto:support@futels.tech" className="font-semibold text-ink underline underline-offset-4">support@futels.tech</a>.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
