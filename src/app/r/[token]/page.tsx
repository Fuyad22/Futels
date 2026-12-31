import { notFound } from "next/navigation";
import { Wordmark } from "@/components/logo";
import { CheckIcon, FileIcon, LockIcon } from "@/components/icons";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "@/components/ui/submit-button";
import { Turnstile } from "@/components/turnstile";
import { getApprovalRequestByToken } from "@/lib/data";
import { approveRequestAction, requestChangesAction } from "@/lib/actions";
import { formatDate, formatTime, formatUsd } from "@/lib/format";
import type { ApprovalRequest } from "@/lib/types";
import "../../workspace.css";

// Private links for one client: keep them out of search results.
export const metadata = {
  title: "Review request",
  robots: { index: false, follow: false },
};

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
          <div className="flex h-[26px] w-[26px] flex-none items-center justify-center rounded-full bg-[#EFE3D3] font-display text-[12px] font-bold text-[#8a5416] shadow-sm ring-1 ring-black/5">
            {request.senderName.charAt(0).toUpperCase()}
          </div>
          <span className="text-[13.5px] text-muted">
            From <b className="font-semibold text-ink">{request.senderName}</b>
          </span>
        </div>

        <h1 className="font-display text-[1.55rem] font-bold leading-tight tracking-tight">
          {request.projectTitle}
        </h1>
        <div className="mt-1.5 text-[13px] text-black/40">
          Sent {formatDate(request.createdAt)} at {formatTime(request.createdAt)}
        </div>

        <div className="mt-6 overflow-hidden rounded-2xl border border-black/10 shadow-sm">
          <div className="flex h-[168px] items-center justify-center bg-paper">
            <FileIcon className="h-[34px] w-[34px] text-black/25" />
          </div>
          <div className="flex items-center justify-between border-t border-black/[0.06] bg-surface px-3.5 py-3">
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

            <Turnstile className="mt-4" size="flexible" />

            <div className="mt-5 flex flex-col gap-3.5">
              <SubmitButton
                formAction={approveRequestAction}
                pendingLabel="Processing…"
                className="w-full !py-3.5 !text-[15px]"
              >
                Approve &amp; pay deposit &mdash; {formatUsd(request.depositCents)}
              </SubmitButton>
              <SubmitButton
                formAction={requestChangesAction}
                variant="ghost"
                pendingLabel="Sending…"
                className="!text-[14px]"
              >
                Request changes instead
              </SubmitButton>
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
      body: `${request.senderName} has been notified and will follow up once the changes are ready.`,
      showCheck: false,
      border: "border-gold-bg",
      bg: "bg-gold-bg/40",
      text: "text-gold-text",
    },
    approved: {
      title: "Approved",
      body: `Thanks — ${request.senderName} has been notified. Deposit payment is handled separately for now.`,
      showCheck: true,
      border: "border-sage-bg",
      bg: "bg-sage-bg/40",
      text: "text-sage-text",
    },
    deposit_paid: {
      title: "Approved & deposit paid",
      body: "You're all set. Work continues on this project.",
      showCheck: true,
      border: "border-sage-bg",
      bg: "bg-sage-bg/40",
      text: "text-sage-text",
    },
  }[request.status as "changes_requested" | "approved" | "deposit_paid"];

  return (
    <div className={`mt-6 rounded-2xl border ${copy.border} ${copy.bg} px-5 py-5 shadow-sm`}>
      <div className={`flex items-center gap-2 text-[15px] font-semibold ${copy.text}`}>
        {copy.showCheck && <CheckIcon className="h-3.5 w-3.5" />}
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
