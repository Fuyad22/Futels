import "server-only";
import { ObjectId } from "mongodb";
import { claimBkashSms, findBkashSms, smsMatches } from "./bkash-sms";
import { getDb } from "./mongodb";
import { SECURITY_PLANS } from "./security-plans";
import { STORE_APPS, type Bilingual } from "./store";

// What can be paid for, and the payments themselves (the `payments` collection). Prices always come from
// here, never from the browser.

export type Period = "month" | "year";

export type PayItem = {
  id: string;
  name: Bilingual;
  monthlyBdt: number;
  yearlyBdt?: number;
  /** Where the customer goes back to. */
  page: string;
};

export function payItems(): PayItem[] {
  const security = SECURITY_PLANS.map((plan) => ({
    id: `security-${plan.id}`,
    name: { en: `Futels Security ${plan.name.en}`, bn: `Futels Security ${plan.name.bn}` },
    monthlyBdt: plan.priceBdt,
    page: "/futels-security",
  }));
  const apps = STORE_APPS.filter((app) => app.priceBdt > 0).map((app) => ({
    id: `store-${app.slug}`,
    name: { en: app.name, bn: app.name },
    monthlyBdt: app.priceBdt,
    yearlyBdt: app.yearlyBdt,
    page: "/store",
  }));
  return [...security, ...apps];
}

export function findPayItem(id: unknown): PayItem | undefined {
  return typeof id === "string" ? payItems().find((item) => item.id === id) : undefined;
}

export function priceFor(item: PayItem, period: Period): number | undefined {
  return period === "year" ? item.yearlyBdt : item.monthlyBdt;
}

export type PaymentStatus = "pending" | "approved" | "rejected";

export type PaymentDoc = {
  _id?: ObjectId;
  userId: string;
  userEmail: string;
  itemId: string;
  itemName: string;
  period: Period;
  amountBdt: number;
  method: "bkash";
  senderNumber: string;
  trxId: string;
  status: PaymentStatus;
  /** Why it was turned down, shown to the customer. */
  note?: string;
  createdAt: Date;
  decidedAt?: Date;
  paidUntil?: Date;
  /** "auto" when the bKash SMS matched; otherwise the email of the person who decided. */
  decidedBy?: string;
};

export type Payment = Omit<PaymentDoc, "_id"> & { id: string };

const toPayment = ({ _id, ...doc }: PaymentDoc): Payment => ({ id: String(_id), ...doc });

let indexes: Promise<unknown> | undefined;

async function collection() {
  const col = (await getDb()).collection<PaymentDoc>("payments");
  // A TrxID can only be used once; the other two make the lists fast.
  indexes ??= Promise.all([
    col.createIndex({ trxId: 1 }, { unique: true }),
    col.createIndex({ userId: 1, createdAt: -1 }),
    col.createIndex({ status: 1, createdAt: -1 }),
  ]).catch((error) => {
    indexes = undefined;
    throw error;
  });
  await indexes;
  return col;
}

/** bKash TrxIDs are 10 letters and digits (a little slack either way). */
export function normaliseTrxId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trx = value.trim().toUpperCase().replace(/\s+/g, "");
  return /^[A-Z0-9]{8,12}$/.test(trx) ? trx : null;
}

/** A Bangladeshi mobile number as 01XXXXXXXXX. */
export function normaliseMobile(value: unknown): string | null {
  if (typeof value !== "string") return null;
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("880")) digits = digits.slice(2);
  return /^01[3-9]\d{8}$/.test(digits) ? digits : null;
}

/** Saves a new pending payment. Returns "duplicate" when that TrxID was already sent. */
export async function createPayment(doc: Omit<PaymentDoc, "_id" | "status" | "createdAt">): Promise<Payment | "duplicate"> {
  const col = await collection();
  const full: PaymentDoc = { ...doc, status: "pending", createdAt: new Date() };
  try {
    const { insertedId } = await col.insertOne(full);
    return toPayment({ ...full, _id: insertedId });
  } catch (error) {
    if ((error as { code?: number }).code === 11000) return "duplicate";
    throw error;
  }
}

export async function paymentsForUser(userId: string): Promise<Payment[]> {
  const col = await collection();
  return (await col.find({ userId }).sort({ createdAt: -1 }).limit(50).toArray()).map(toPayment);
}

export async function paymentsForAdmin(): Promise<Payment[]> {
  const col = await collection();
  const pending = await col.find({ status: "pending" }).sort({ createdAt: 1 }).toArray();
  const recent = await col.find({ status: { $ne: "pending" } }).sort({ decidedAt: -1 }).limit(50).toArray();
  return [...pending, ...recent].map(toPayment);
}

function addPeriod(from: Date, period: Period): Date {
  const until = new Date(from);
  if (period === "year") until.setFullYear(until.getFullYear() + 1);
  else until.setMonth(until.getMonth() + 1);
  return until;
}

/** Approves or rejects a pending payment. Returns the updated payment, or null if it wasn't pending. */
export async function decidePayment(id: string, approve: boolean, note?: string, decidedBy?: string): Promise<Payment | null> {
  if (!ObjectId.isValid(id)) return null;
  const col = await collection();
  const now = new Date();
  const current = await col.findOne({ _id: new ObjectId(id), status: "pending" });
  if (!current) return null;
  // A renewal paid before the old period ends adds on to it, so nobody loses days by paying early.
  let start = now;
  if (approve) {
    const active = await col.findOne(
      { userId: current.userId, itemId: current.itemId, status: "approved", paidUntil: { $gt: now } },
      { sort: { paidUntil: -1 } },
    );
    if (active?.paidUntil) start = active.paidUntil;
  }
  const update = approve
    ? { status: "approved" as const, decidedAt: now, decidedBy, paidUntil: addPeriod(start, current.period) }
    : { status: "rejected" as const, decidedAt: now, decidedBy, note: note?.slice(0, 300) || undefined };
  const updated = await col.findOneAndUpdate({ _id: current._id, status: "pending" }, { $set: update }, { returnDocument: "after" });
  return updated ? toPayment(updated) : null;
}

/** The pending payment with this TrxID, if any. */
export async function pendingPaymentByTrx(trxId: string): Promise<Payment | null> {
  const doc = await (await collection()).findOne({ trxId, status: "pending" });
  return doc ? toPayment(doc) : null;
}

/**
 * Approves a pending payment by itself when the forwarded bKash SMS proves it (see bkash-sms.ts).
 * Returns the approved payment, or null when there is no matching SMS yet (it then waits for a person).
 */
export async function autoConfirm(payment: Payment): Promise<Payment | null> {
  if (payment.status !== "pending") return null;
  const sms = await findBkashSms(payment.trxId);
  if (!sms || sms.usedBy || !smsMatches(sms, payment)) return null;
  if (!(await claimBkashSms(sms.trxId, payment.id))) return null;
  return decidePayment(payment.id, true, undefined, "auto");
}
