"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "./auth/session";
import { escapeHtml, sendNotificationEmail } from "./email";
import { isDatabaseConfigured } from "./mongodb";
import { adminEmails, manualPaymentsOn } from "./payments-config";
import { emailCustomerDecision } from "./payment-notify";
import { autoConfirm, createPayment, decidePayment, findPayItem, normaliseMobile, normaliseTrxId, priceFor, type Period } from "./payments";
import { isRateLimited } from "./rate-limit";

export type PayState =
  | { status: "idle" }
  | { status: "error"; message: { en: string; bn: string } }
  | { status: "sent"; amountBdt: number; trxId: string }
  /** The bKash SMS had already arrived and matched, so it is confirmed straight away. */
  | { status: "confirmed"; amountBdt: number; trxId: string; paidUntil: string };

const err = (en: string, bn: string): PayState => ({ status: "error", message: { en, bn } });

/** The customer's "I have paid" form on /pay. */
export async function submitPaymentAction(_prev: PayState, formData: FormData): Promise<PayState> {
  const user = await getCurrentUser();
  if (!user) return err("Please log in again, then try once more.", "আবার লগইন করে আরেকবার চেষ্টা করুন।");
  if (!manualPaymentsOn() || !isDatabaseConfigured()) return err("Payments are not open yet.", "পেমেন্ট এখনো চালু হয়নি।");
  if (isRateLimited(`pay:${user.id}`, 5, 60 * 60 * 1000)) {
    return err("Too many tries. Please wait an hour, or write to us.", "অনেকবার চেষ্টা হয়েছে। এক ঘণ্টা পরে চেষ্টা করুন, বা আমাদের লিখুন।");
  }

  const item = findPayItem(formData.get("item"));
  const period: Period = formData.get("period") === "year" ? "year" : "month";
  const amountBdt = item ? priceFor(item, period) : undefined;
  if (!item || !amountBdt) return err("That plan isn't available. Please go back and choose again.", "এই প্ল্যানটা পাওয়া যাচ্ছে না। ফিরে গিয়ে আবার বেছে নিন।");

  const senderNumber = normaliseMobile(formData.get("sender"));
  if (!senderNumber) return err("Enter the bKash number you paid from, like 01XXXXXXXXX.", "যে বিকাশ নম্বর থেকে টাকা পাঠিয়েছেন সেটা লিখুন, যেমন 01XXXXXXXXX।");
  const trxId = normaliseTrxId(formData.get("trx"));
  if (!trxId) return err("Enter the TrxID from the bKash message (10 letters and numbers).", "বিকাশ মেসেজের TrxID লিখুন (১০টা অক্ষর আর সংখ্যা)।");

  const saved = await createPayment({
    userId: user.id,
    userEmail: user.email,
    itemId: item.id,
    itemName: item.name.en,
    period,
    amountBdt,
    method: "bkash",
    senderNumber,
    trxId,
  });
  if (saved === "duplicate") return err("This TrxID has already been sent. If that wasn't you, write to us.", "এই TrxID আগেই জমা হয়েছে। আপনি না হলে আমাদের জানান।");

  // The bKash SMS usually arrives before the customer finishes typing: if it matches, confirm at once.
  const confirmed = await autoConfirm(saved).catch(() => null);
  if (confirmed?.paidUntil) {
    await emailCustomerDecision(confirmed);
    await sendNotificationEmail(
      `bKash payment confirmed automatically: ৳${amountBdt} (${trxId})`,
      `<p>${escapeHtml(user.email || user.name)} paid <b>৳${amountBdt}</b> for <b>${escapeHtml(item.name.en)}</b> (${period}). The bKash SMS matched (TrxID ${escapeHtml(trxId)}, from ${escapeHtml(senderNumber)}), so it was approved automatically.</p>`,
    );
    revalidatePath("/dashboard/payments");
    return { status: "confirmed", amountBdt, trxId, paidUntil: confirmed.paidUntil.toISOString() };
  }

  await sendNotificationEmail(
    `New bKash payment to check: ৳${amountBdt} (${trxId})`,
    `<p>${escapeHtml(user.email || user.name)} says they paid <b>৳${amountBdt}</b> for <b>${escapeHtml(item.name.en)}</b> (${period}).</p>
     <p>From: ${escapeHtml(senderNumber)}<br>TrxID: <b>${escapeHtml(trxId)}</b></p>
     <p>No matching bKash SMS yet. If one arrives it is approved automatically; otherwise check it at https://www.futels.com/admin/payments</p>`,
  );
  revalidatePath("/dashboard/payments");
  return { status: "sent", amountBdt, trxId };
}

/** Approve or reject, from /admin/payments. Only for the emails in ADMIN_EMAILS. */
export async function decidePaymentAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user || !user.email || !adminEmails().includes(user.email.toLowerCase())) return;
  const id = String(formData.get("id") ?? "");
  const approve = formData.get("decision") === "approve";
  const note = String(formData.get("note") ?? "").trim();
  const payment = await decidePayment(id, approve, note, user.email);
  if (!payment) return;
  await emailCustomerDecision(payment);
  revalidatePath("/admin/payments");
  revalidatePath("/dashboard/payments");
}
