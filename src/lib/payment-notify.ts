import "server-only";
import { canSendEmail, escapeHtml, sendEmail } from "./email";
import type { Payment } from "./payments";

/** Tells the customer their payment was confirmed or turned down. */
export async function emailCustomerDecision(payment: Payment): Promise<void> {
  if (!payment.userEmail || !canSendEmail()) return;
  const approved = payment.status === "approved";
  const until = payment.paidUntil?.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Dhaka" });
  const subject = approved ? `Payment confirmed: ${payment.itemName}` : `We couldn't confirm your payment`;
  const html = approved
    ? `<p>We received your bKash payment of <b>৳${payment.amountBdt}</b> (TrxID ${escapeHtml(payment.trxId)}) for <b>${escapeHtml(payment.itemName)}</b>.</p><p>It is active until <b>${until}</b>. Thank you!</p><p>Futels</p>`
    : `<p>We couldn't match your bKash payment (TrxID ${escapeHtml(payment.trxId)}, ৳${payment.amountBdt}) to a payment we received.</p>${payment.note ? `<p>Reason: ${escapeHtml(payment.note)}</p>` : ""}<p>If you did pay, reply to this email with a screenshot of the bKash message and we'll sort it out.</p><p>Futels</p>`;
  await sendEmail({ to: payment.userEmail, subject, html, text: subject });
}
