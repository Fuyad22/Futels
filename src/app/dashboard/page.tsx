import Link from "next/link";
import { AppHeader } from "@/components/app-header";
import { Notice } from "@/components/auth/auth-shell";
import { StatusPill } from "@/components/status-pill";
import { CheckIcon, PlusIcon } from "@/components/icons";
import { buttonVariants } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { getApprovalRequests } from "@/lib/data";
import { formatDate, formatTime, formatUsd } from "@/lib/format";
import { PRIVATE_PAGE } from "@/lib/seo";

export const metadata = {
  title: "Dashboard",
  robots: PRIVATE_PAGE,
};

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const user = await requireUser();
  const { verified } = await searchParams;
  const requests = await getApprovalRequests(user.id);

  const count = (statuses: string[]) => requests.filter((r) => statuses.includes(r.status)).length;
  const stats = [
    { label: "Awaiting client", value: count(["awaiting_client"]) },
    { label: "Changes requested", value: count(["changes_requested"]) },
    { label: "Approved", value: count(["approved", "deposit_paid"]) },
  ];
  const firstName = user.name.split(" ")[0];

  return (
    <div className="min-h-screen">
      <AppHeader user={user} current="dashboard" />

      <main className="mx-auto flex max-w-[1120px] flex-col gap-8 px-5 py-10 sm:px-10">
        {verified === "1" && <Notice>Email confirmed. You&rsquo;re all set.</Notice>}

        <div>
          <h1 className="font-display text-[2rem] font-semibold tracking-tight">Hi, {firstName}</h1>
          <p className="mt-1 text-[15px] text-muted">Here&rsquo;s where your client approvals stand.</p>
        </div>

        <section aria-label="Overview" className="grid gap-3 sm:grid-cols-3">
          {stats.map((stat) => (
            <div key={stat.label} className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
              <p className="text-[13px] text-muted">{stat.label}</p>
              <p className="mt-1 font-display text-[2rem] font-semibold tabular-nums">{stat.value}</p>
            </div>
          ))}
        </section>

        <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <section className="rounded-2xl border border-line bg-surface p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="font-display text-[1.15rem] font-semibold">Recent requests</h2>
              {requests.length > 0 && (
                <Link href="/approvals" className="text-[13.5px] font-semibold text-muted hover:text-ink">
                  View all
                </Link>
              )}
            </div>
            {requests.length === 0 ? (
              <div className="flex flex-col items-start gap-3 rounded-xl bg-paper p-5">
                <p className="text-[14.5px] text-muted">
                  No requests yet. Send your first one and your client can approve it from a single link.
                </p>
                <Link href="/new" className={buttonVariants({ variant: "primary" })}>
                  <PlusIcon className="h-[15px] w-[15px]" />
                  New request
                </Link>
              </div>
            ) : (
              <ul className="flex flex-col divide-y divide-line">
                {requests.slice(0, 5).map((request) => (
                  <li key={request.id}>
                    <Link href={`/r/${request.token}`} className="flex items-center gap-4 py-3 hover:opacity-80">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14.5px] font-semibold">{request.clientName}</p>
                        <p className="truncate text-[13px] text-muted">{request.projectTitle}</p>
                      </div>
                      <StatusPill status={request.status} />
                      <div className="hidden w-[92px] text-right sm:block">
                        <p className="font-mono text-[13px] tabular-nums">{formatUsd(request.depositCents)}</p>
                        <p className="text-[11.5px] text-muted">
                          {formatDate(request.createdAt)}, {formatTime(request.createdAt)}
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-6 shadow-sm">
            <h2 className="font-display text-[1.15rem] font-semibold">Your account</h2>
            <dl className="flex flex-col gap-3 text-[14px]">
              <div>
                <dt className="text-muted">Email</dt>
                <dd className="mt-0.5 flex flex-wrap items-center gap-2 font-semibold">
                  {user.email}
                  <span className="inline-flex items-center gap-1 rounded-full bg-sage-bg px-2 py-0.5 text-[11.5px] text-sage-text">
                    <CheckIcon className="h-3 w-3" /> Verified
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-muted">Two-factor authentication</dt>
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
                  Turn on two-factor authentication so a stolen password isn&rsquo;t enough to get in.
                </p>
                <Link href="/dashboard/security" className="mt-2 inline-block font-semibold text-[#7a4a10] underline underline-offset-4">
                  Set it up
                </Link>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
