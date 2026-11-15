import "server-only";
import { getDb } from "./mongodb";

// Automatic checking of bKash payments without a merchant API: the phone that holds the Futels bKash SIM forwards
// each incoming bKash SMS to /api/webhooks/bkash-sms. A customer's TrxID is approved automatically only when
// an SMS from bKash with the SAME TrxID, at least the SAME amount and the SAME sender number has arrived.
// Anything that doesn't match exactly stays pending for a person to check at /admin/payments.

export type BkashSms = {
  trxId: string;
  amountBdt: number;
  /** The customer's number, 01XXXXXXXXX. */
  from: string;
  /** "send-money", "payment" (merchant) or "cash-in". */
  kind: "send-money" | "payment" | "cash-in";
};

export type BkashSmsDoc = BkashSms & {
  text: string;
  receivedAt: Date;
  /** The payment this SMS confirmed, once used (an SMS confirms one payment only). */
  usedBy?: string;
};

/**
 * Reads a bKash "money received" SMS. Returns null for anything else (OTPs, offers, money sent out).
 * Examples it reads:
 *   You have received Tk 500.00 from 01712345678. Fee Tk 0.00. Balance Tk 1,500.00. TrxID 9A1B2C3D4E at 16/11/2026 10:30
 *   You have received payment Tk 500.00 from 01712345678. Ref Futels. Fee Tk 0.00. Balance Tk 1,500.00. TrxID 9A1B2C3D4E at 16/11/2026 10:30
 *   Cash In Tk 500.00 from 01712345678 successful. Fee Tk 0.00. Balance Tk 1,500.00. TrxID 9A1B2C3D4E at 16/11/2026 10:30
 */
export function parseBkashSms(text: string): BkashSms | null {
  const flat = text.replace(/\s+/g, " ").trim();
  const received = /you have received(?: payment)?\s+tk\s*([\d,]+(?:\.\d{1,2})?)\s+from\s+(\+?8?8?01\d{9})/i.exec(flat);
  const cashIn = /cash in\s+tk\s*([\d,]+(?:\.\d{1,2})?)\s+from\s+(\+?8?8?01\d{9})/i.exec(flat);
  const match = received ?? cashIn;
  const trx = /trxid[:\s]+([A-Z0-9]{8,12})\b/i.exec(flat);
  if (!match || !trx) return null;
  const amountBdt = Number(match[1].replace(/,/g, ""));
  if (!Number.isFinite(amountBdt) || amountBdt <= 0) return null;
  const from = match[2].replace(/^\+?88/, "");
  const kind = cashIn && !received ? "cash-in" : /received payment/i.test(flat) ? "payment" : "send-money";
  return { trxId: trx[1].toUpperCase(), amountBdt, from, kind };
}

/** Only messages whose sender is bKash itself count (the phone app sends the sender name along). */
export function isFromBkash(sender: unknown): boolean {
  return typeof sender === "string" && sender.trim().toLowerCase() === "bkash";
}

let index: Promise<unknown> | undefined;

async function collection() {
  const col = (await getDb()).collection<BkashSmsDoc>("bkash_sms");
  index ??= col.createIndex({ trxId: 1 }, { unique: true }).catch((error) => {
    index = undefined;
    throw error;
  });
  await index;
  return col;
}

/** Stores a forwarded SMS. The same SMS forwarded twice is stored once. */
export async function saveBkashSms(sms: BkashSms, text: string): Promise<void> {
  const col = await collection();
  await col.updateOne({ trxId: sms.trxId }, { $setOnInsert: { ...sms, text: text.slice(0, 500), receivedAt: new Date() } }, { upsert: true });
}

export async function findBkashSms(trxId: string): Promise<BkashSmsDoc | null> {
  return (await collection()).findOne({ trxId });
}

/** Marks the SMS as used by a payment. False if another payment already used it. */
export async function claimBkashSms(trxId: string, paymentId: string): Promise<boolean> {
  const result = await (await collection()).updateOne({ trxId, usedBy: { $exists: false } }, { $set: { usedBy: paymentId } });
  return result.modifiedCount === 1;
}

/** Does this SMS prove that payment? Same TrxID, at least the price, from the number the customer gave. */
export function smsMatches(sms: BkashSms, payment: { trxId: string; amountBdt: number; senderNumber: string }): boolean {
  return sms.trxId === payment.trxId && sms.amountBdt >= payment.amountBdt && sms.from === payment.senderNumber;
}
