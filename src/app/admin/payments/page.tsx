import { notFound } from "next/navigation";
import { Wordmark } from "@/components/logo";
import { SubmitButton } from "@/components/ui/submit-button";
import { requireUser } from "@/lib/auth/session";
import { formatDate, formatTime } from "@/lib/format";
import { isDatabaseConfigured } from "@/lib/mongodb";
import { decidePaymentAction } from "@/lib/payment-actions";
import { findBkashSms } from "@/lib/bkash-sms";
import { paymentsForAdmin } from "@/lib/payments";
import { adminEmails, bkashNumber } from "@/lib/payments-config";
import { PRIVATE_PAGE } from "@/lib/seo";

export const metadata = { title: "Payments to check", robots: PRIVATE_PAGE };

const when = (d: Date) => `${formatDate(d.toISOString())}, ${formatTime(d.toISOString())}`;

// Owner only (ADMIN_EMAILS): match each TrxID with the bKash SMS, then approve or reject it. Anyone else gets a 404.
export default async function AdminPaymentsPage() {
  const user = await requireUser();
  if (!user.email || !adminEmails().includes(user.email.toLowerCase())) notFound();
  const payments = isDatabaseConfigured() ? await paymentsForAdmin() : [];
  const pending = payments.filter((p) => p.status === "pending");
  const decided = payments.filter((p) => p.status !== "pending");
  // What the forwarded bKash SMS says for each waiting TrxID (none yet, or a mismatch).
  const smsFor = new Map(await Promise.all(pending.map(async (p) => [p.id, await findBkashSms(p.trxId).catch(() => null)] as const)));

  return (
    <div className="min-h-screen bg-paper">
      <main className="mx-auto flex max-w-[960px] flex-col gap-6 px-5 py-10 sm:px-10">
        <Wordmark size={20} />
        <div>
          <h1 className="font-display text-[2rem] font-semibold tracking-tight">Payments to check</h1>
          <p className="mt-1 text-[14.5px] text-muted">
            Payments whose bKash SMS matched are approved automatically. These are the rest: open bKash on the phone for{" "}
            {bkashNumber() || "(BKASH_NUMBER not set)"} and find each TrxID. Approve only when the TrxID, amount and sender all match.
          </p>
        </div>

        <section className="flex flex-col gap-3">
          <h2 className="text-[17px] font-semibold">Waiting ({pending.length})</h2>
          {pending.length === 0 ? <p className="text-[14px] text-muted">Nothing to check.</p> : null}
          {pending.map((p) => (
            <article key={p.id} className="rounded-2xl border border-line bg-white p-5 shadow-sm">
              <p className="text-[16px] font-semibold">
                ৳{p.amountBdt} · {p.itemName} ({p.period})
              </p>
              <dl className="mt-2 grid grid-cols-[8rem_1fr] gap-x-3 gap-y-1 text-[14px]">
                <dt className="text-muted">TrxID</dt>
                <dd className="font-mono font-semibold">{p.trxId}</dd>
                <dt className="text-muted">From</dt>
                <dd className="font-mono">{p.senderNumber}</dd>
                <dt className="text-muted">Account</dt>
                <dd className="break-all">{p.userEmail || p.userId}</dd>
                <dt className="text-muted">Sent</dt>
                <dd>{when(p.createdAt)}</dd>
                <dt className="text-muted">bKash SMS</dt>
                <dd>
                  {(() => {
                    const sms = smsFor.get(p.id);
                    if (!sms) return "Not received (yet)";
                    return `৳${sms.amountBdt} from ${sms.from}${sms.usedBy ? ", already used by another payment" : ""}: does not match`;
                  })()}
                </dd>
              </dl>
              <div className="mt-4 flex flex-wrap items-end gap-3">
                <form action={decidePaymentAction}>
                  <input type="hidden" name="id" value={p.id} />
                  <input type="hidden" name="decision" value="approve" />
                  <SubmitButton pendingLabel="Approving…">Approve</SubmitButton>
                </form>
                <form action={decidePaymentAction} className="flex flex-1 flex-wrap items-end gap-2">
                  <input type="hidden" name="id" value={p.id} />
                  <input type="hidden" name="decision" value="reject" />
                  <input
                    name="note"
                    placeholder="Reason (shown to the customer)"
                    className="h-10 min-w-[12rem] flex-1 rounded-xl border border-line bg-white px-3 text-[14px] outline-none focus:border-ink"
                  />
                  <SubmitButton variant="secondary" pendingLabel="Rejecting…">
                    Reject
                  </SubmitButton>
                </form>
              </div>
            </article>
          ))}
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-[17px] font-semibold">Recently decided</h2>
          {decided.length === 0 ? <p className="text-[14px] text-muted">None yet.</p> : null}
          <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
            {decided.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-[14px]">
                <span>
                  ৳{p.amountBdt} · {p.itemName} · <span className="font-mono">{p.trxId}</span> · {p.userEmail}
                </span>
                <span className={p.status === "approved" ? "text-sage-text" : "text-[#a5320f]"}>
                  {p.status === "approved"
                    ? `Approved${p.decidedBy === "auto" ? " automatically" : ""}, until ${p.paidUntil ? formatDate(p.paidUntil.toISOString()) : "?"}`
                    : "Rejected"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
