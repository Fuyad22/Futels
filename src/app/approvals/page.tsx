import Link from "next/link";
import { Wordmark } from "@/components/logo";
import { StatusPill } from "@/components/status-pill";
import { PlusIcon } from "@/components/icons";
import { buttonVariants } from "@/components/ui/button";
import { ACCOUNT, getApprovalRequests } from "@/lib/data";
import { formatDate, formatTime, formatUsd } from "@/lib/format";

export const metadata = {
  title: "Approvals — Futels",
};

export default async function DashboardPage() {
  const requests = await getApprovalRequests();

  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between border-b border-line bg-surface px-6 py-4 sm:px-10">
        <Link href="/" className="flex items-center">
          <Wordmark size={19} />
        </Link>
        <div className="flex items-center gap-5">
          <Link href="/new" className={buttonVariants({ variant: "primary" })}>
            <PlusIcon className="h-[15px] w-[15px]" />
            New request
          </Link>
          <div className="flex h-[34px] w-[34px] flex-none items-center justify-center rounded-full bg-[#EFE3D3] font-display text-[13px] font-bold text-[#8a5416]">
            {ACCOUNT.initial}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1120px] px-6 pt-11 sm:px-10">
        <h1 className="font-display text-[2rem] font-bold tracking-tight">
          Approvals
        </h1>
      </div>

      <div className="mx-auto max-w-[1120px] px-6 pb-16 pt-6 sm:px-10">
        {requests.length === 0 ? (
          <p className="rounded-xl border border-line bg-surface px-6 py-10 text-center text-muted">
            No requests yet.{" "}
            <Link href="/new" className="font-semibold text-brass">
              Send your first one
            </Link>
            .
          </p>
        ) : (
          <div className="flex flex-col">
            <div className="grid grid-cols-[2.3fr_1fr_0.8fr_0.9fr] gap-4 px-5 pb-3 text-[12.5px] tracking-wide text-black/40 uppercase">
              <div>Client &amp; project</div>
              <div>Status</div>
              <div>Deposit</div>
              <div>Sent</div>
            </div>
            <div className="flex flex-col gap-2.5">
              {requests.map((request) => (
                <Link
                  key={request.id}
                  href={`/r/${request.token}`}
                  className="grid grid-cols-[2.3fr_1fr_0.8fr_0.9fr] items-center gap-4 rounded-xl border border-black/[0.07] bg-surface px-5 py-4.5 transition-colors hover:border-black/15"
                >
                  <div>
                    <div className="text-[15px] font-semibold">
                      {request.clientName}
                    </div>
                    <div className="mt-0.5 text-[13.5px] text-muted">
                      {request.projectTitle}
                    </div>
                  </div>
                  <div>
                    <StatusPill status={request.status} />
                  </div>
                  <div className="font-mono text-[14px] tabular-nums">
                    {formatUsd(request.depositCents)}
                  </div>
                  <div>
                    <div className="text-[13.5px] text-muted">
                      {formatDate(request.createdAt)}
                    </div>
                    <div className="mt-0.5 text-[11.5px] text-muted/70">
                      {formatTime(request.createdAt)}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
