import { timingSafeEqual } from "node:crypto";
import { isFromBkash, parseBkashSms, saveBkashSms } from "@/lib/bkash-sms";
import { escapeHtml, sendNotificationEmail } from "@/lib/email";
import { isDatabaseConfigured } from "@/lib/mongodb";
import { emailCustomerDecision } from "@/lib/payment-notify";
import { autoConfirm, pendingPaymentByTrx } from "@/lib/payments";

export const dynamic = "force-dynamic";

// The phone holding the Futels bKash SIM forwards each SMS here (see src/lib/bkash-sms.ts). It must send the
// shared secret BKASH_SMS_SECRET as "Authorization: Bearer <secret>" (or an "x-futels-key" header), and JSON with
// the SMS sender and text, e.g. {"from": "bKash", "text": "You have received Tk 500.00 from 017..."}.
// Anything not from bKash, or not a "money received" message, is ignored and not stored.

function authorised(request: Request): boolean {
  // Trimmed on both sides: a key copied from a text file easily picks up a stray space or line break.
  const secret = (process.env.BKASH_SMS_SECRET ?? "").trim();
  if (secret.length < 24) return false;
  const header = (request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? request.headers.get("x-futels-key") ?? "").trim();
  const a = Buffer.from(header);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

const pick = (body: Record<string, unknown>, keys: string[]) => {
  for (const key of keys) if (typeof body[key] === "string") return body[key] as string;
  return "";
};

export async function POST(request: Request) {
  if (!authorised(request)) return new Response("Unauthorised", { status: 401 });
  if (!isDatabaseConfigured()) return new Response("No database", { status: 503 });

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return new Response("Send JSON", { status: 400 });
  }
  const sender = pick(body, ["from", "sender", "address", "number"]);
  const text = pick(body, ["text", "message", "body", "content", "msg"]);
  if (!isFromBkash(sender)) return Response.json({ ok: true, used: false, reason: "not from bKash" });
  const sms = parseBkashSms(text);
  if (!sms) return Response.json({ ok: true, used: false, reason: "not a money-received message" });

  await saveBkashSms(sms, text);

  // A customer may have typed this TrxID already: confirm that payment now.
  const pending = await pendingPaymentByTrx(sms.trxId);
  const confirmed = pending ? await autoConfirm(pending) : null;
  if (confirmed) {
    await emailCustomerDecision(confirmed);
    await sendNotificationEmail(
      `bKash payment confirmed automatically: ৳${confirmed.amountBdt} (${confirmed.trxId})`,
      `<p>${escapeHtml(confirmed.userEmail)} paid <b>৳${confirmed.amountBdt}</b> for <b>${escapeHtml(confirmed.itemName)}</b>. The bKash SMS matched, so it was approved automatically.</p>`,
    );
  } else if (pending) {
    await sendNotificationEmail(
      `bKash SMS does not match a payment: ${sms.trxId}`,
      `<p>An SMS for TrxID <b>${escapeHtml(sms.trxId)}</b> (৳${sms.amountBdt} from ${escapeHtml(sms.from)}) arrived, but the customer's payment says ৳${pending.amountBdt} from ${escapeHtml(pending.senderNumber)}. Check it at https://www.futels.com/admin/payments</p>`,
    );
  }
  return Response.json({ ok: true, used: Boolean(confirmed), trxId: sms.trxId });
}
