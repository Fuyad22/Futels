import { notFound } from "next/navigation";
import { Wordmark } from "@/components/logo";
import { FileIcon, LockIcon } from "@/components/icons";
import { Textarea } from "@/components/ui/textarea";
import { ACCOUNT, getApprovalRequestByToken } from "@/lib/data";
import { approveRequestAction, requestChangesAction } from "@/lib/actions";
import { formatDate, formatTime, formatUsd } from "@/lib/format";
import type { ApprovalRequest } from "@/lib/types";

export default async function ClientApprovalPage({
  params,
}: PageProps<"/r/[token]">) {
  const { token } = await params;
  const request = await getApprovalRequestByToken(token);
  if (!request) notFound();

  return (
    <div className="min-h-screen bg-surface">
      <div className="mx-auto max-w-[430px] px-5 pt-8">
        <div className="mb-5 flex items-center gap-2.5">
          <div className="flex h-[26px] w-[26px] flex-none items-center justify-center rounded-full bg-[#EFE3D3] font-display text-[12px] font-bold text-[#8a5416]">
            {ACCOUNT.initial}
          </div>
          <span className="text-[13.5px] text-muted">
            From <b className="font-semibold text-ink">{ACCOUNT.name}</b>
          </span>
        </div>

        <h1 className="font-display text-[1.55rem] font-bold leading-tight tracking-tight">
          {request.projectTitle}
        </h1>
        <div className="mt-1.5 text-[13px] text-black/40">
          Sent {formatDate(request.createdAt)} at {formatTime(request.createdAt)}
        </div>

        <div className="mt-6 overflow-hidden rounded-2xl border border-black/10">
          <div className="flex h-[168px] items-center justify-center bg-paper">
            <FileIcon className="h-[34px] w-[34px] text-black/25" />
          </div>
          <div className="flex items-center justify-between bg-surface px-3.5 py-3">
            <span className="text-[13.5px] text-[#46454A]">
              {request.deliverableLabel}
            </span>
          </div>
        </div>

        {request.status === "awaiting_client" ? (
          <form className="mt-6">
            <input type="hidden" name="token" value={request.token} />
            <div className="flex flex-col gap-2">
              <label
                htmlFor="clientNote"
                className="text-[13px] font-semibold text-[#46454A]"
              >
                Your notes{" "}
                <span className="font-normal text-black/40">
                  (one round included)
                </span>
              </label>
              <Textarea
                id="clientNote"
                name="clientNote"
                rows={3}
                placeholder="Anything you'd like changed?"
              />
            </div>

            <div className="mt-5 flex flex-col gap-3.5">
              <button
                formAction={approveRequestAction}
                className="w-full cursor-pointer rounded-full bg-brass py-3.5 text-[15px] font-semibold text-brass-ink transition-opacity hover:opacity-90"
              >
                Approve &amp; pay deposit &mdash; {formatUsd(request.depositCents)}
              </button>
              <button
                formAction={requestChangesAction}
                className="cursor-pointer py-1.5 text-[14px] font-semibold text-muted hover:text-ink"
              >
                Request changes instead
              </button>
            </div>
          </form>
        ) : (
          <ResolvedNotice request={request} />
        )}
      </div>

      <div className="mt-10 flex flex-col items-center gap-2.5 border-t border-line px-5 py-7">
        <div className="flex items-center gap-1.5 text-[12.5px] text-black/40">
          <LockIcon className="h-[13px] w-[13px]" />
          Secure payment &middot; One round of revisions included
        </div>
        <div className="flex items-center gap-1.5 text-[12px] text-black/40">
          Sent via <Wordmark size={12} />
        </div>
      </div>
    </div>
  );
}

function ResolvedNotice({ request }: { request: ApprovalRequest }) {
  const copy = {
    changes_requested: {
      title: "Changes requested",
      body: `${ACCOUNT.name} has been notified and will follow up once the changes are ready.`,
    },
    approved: {
      title: "Approved",
      body: `Thanks — ${ACCOUNT.name} has been notified. Deposit payment is handled separately for now.`,
    },
    deposit_paid: {
      title: "Approved & deposit paid",
      body: "You're all set. Work continues on this project.",
    },
  }[request.status as "changes_requested" | "approved" | "deposit_paid"];

  return (
    <div className="mt-6 rounded-2xl border border-sage-bg bg-sage-bg/40 px-5 py-5">
      <div className="text-[15px] font-semibold text-sage-text">
        {copy.title}
      </div>
      <p className="mt-1.5 text-[14px] text-[#46454A]">{copy.body}</p>
      {request.clientNote && (
        <div className="mt-4 rounded-lg border border-black/10 bg-surface px-3.5 py-3 text-[14px] text-[#46454A]">
          &ldquo;{request.clientNote}&rdquo;
        </div>
      )}
    </div>
  );
}
