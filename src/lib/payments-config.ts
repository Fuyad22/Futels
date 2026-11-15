// Manual bKash payments, for the time before Futels has a payment gateway (that needs a trade licence and a
// business bank account). The customer sends money with bKash "Send Money", types the transaction ID (TrxID)
// into /pay, and the owner approves it at /admin/payments after checking it against the bKash SMS.
//
// Turned on by setting BKASH_NUMBER (the number customers pay to) in the Vercel environment. Without it the
// Subscribe buttons keep going to the contact form, exactly as before. Nothing here reads a database.

/** The bKash number customers send money to, or "" when manual payments are off. */
export function bkashNumber(): string {
  return (process.env.BKASH_NUMBER ?? "").replace(/[^\d+]/g, "");
}

/** "Personal" or "Merchant": what the customer chooses in the bKash app (Send Money or Payment). */
export function bkashAccountType(): "personal" | "merchant" {
  return process.env.BKASH_ACCOUNT_TYPE?.toLowerCase() === "merchant" ? "merchant" : "personal";
}

export function manualPaymentsOn(): boolean {
  return bkashNumber().length >= 11;
}

/** Signed-in emails allowed to approve payments (ADMIN_EMAILS, comma-separated). */
export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}
