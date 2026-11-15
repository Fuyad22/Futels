import { AppHeader } from "@/components/app-header";
import { requireUser } from "@/lib/auth/session";
import { formatDate, formatTime } from "@/lib/format";
import { isDatabaseConfigured } from "@/lib/mongodb";
import { paymentsForUser, type Payment } from "@/lib/payments";
import { PRIVATE_PAGE } from "@/lib/seo";

export const metadata = { title: "Payments", robots: PRIVATE_PAGE };

const STATUS: Record<Payment["status"], { label: string; tone: string }> = {
  pending: { label: "Being checked", tone: "bg-[#fdf6ec] text-[#7a4a10]" },
  approved: { label: "Confirmed", tone: "bg-sage-bg text-sage-text" },
  rejected: { label: "Not confirmed", tone: "bg-[#fdf1ec] text-[#a5320f]" },
};

const when = (d: Date) => `${formatDate(d.toISOString())}, ${formatTime(d.toISOString())}`;

export default async function PaymentsPage() {
  const user = await requireUser();
  const payments = isDatabaseConfigured() ? await paymentsForUser(user.id) : [];

  return (
    <div className="min-h-screen">
      <AppHeader user={user} current="dashboard" />
      <main className="mx-auto flex max-w-[860px] flex-col gap-6 px-5 py-10 sm:px-10">
        <div>
          <h1 className="font-display text-[2rem] font-semibold tracking-tight">Payments</h1>
          <p className="mt-1 text-[15px] text-muted">bKash payments you sent us, and whether we have confirmed them.</p>
        </div>
        {payments.length === 0 ? (
          <p className="rounded-2xl border border-line bg-surface p-6 text-[14.5px] text-muted">No payments yet.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {payments.map((p) => (
              <li key={p.id} className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[15px] font-semibold">
                    {p.itemName} · ৳{p.amountBdt} / {p.period}
                  </p>
                  <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-medium ${STATUS[p.status].tone}`}>{STATUS[p.status].label}</span>
                </div>
                <p className="mt-1 text-[13.5px] text-muted">
                  Sent {when(p.createdAt)} · TrxID <span className="font-mono">{p.trxId}</span>
                </p>
                {p.status === "approved" && p.paidUntil ? (
                  <p className="mt-1 text-[13.5px]">Active until {when(p.paidUntil)}</p>
                ) : null}
                {p.status === "rejected" ? (
                  <p className="mt-1 text-[13.5px]">
                    {p.note ? `${p.note}. ` : ""}If you did pay, write to{" "}
                    <a href="mailto:support@futels.tech" className="font-semibold underline underline-offset-4">
                      support@futels.tech
                    </a>{" "}
                    with a screenshot of the bKash message.
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
