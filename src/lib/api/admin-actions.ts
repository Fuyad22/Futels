"use server";

import { revalidatePath } from "next/cache";
import { assertAdmin, signedInAdmin } from "@/lib/admin";
import { hashKey, newApiKey, shownPart } from "./keys";
import { revokeForKey } from "./oauth-store";
import { isPlanId } from "./plans";
import { deleteKey, insertKey, updateKey } from "./store";

// The admin page's actions (app/admin/api): make a key after a customer has paid, extend it, turn it off or on,
// delete it. The full key is shown once, right after it is made; only its hash is kept.

export type MakeKeyState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "made"; key: string; name: string; at: number };

const MONTHS = [0, 1, 3, 6, 12];

function addMonths(from: Date, months: number): Date {
  const date = new Date(from);
  date.setUTCMonth(date.getUTCMonth() + months);
  return date;
}

export async function makeKeyAction(_previous: MakeKeyState, formData: FormData): Promise<MakeKeyState> {
  const admin = await signedInAdmin();
  if (!admin) return { status: "error", message: "Only admins can make keys." };
  const name = String(formData.get("name") ?? "").trim().slice(0, 120);
  const email = String(formData.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  const plan = formData.get("plan");
  const months = Number(formData.get("months"));
  const note = String(formData.get("note") ?? "").trim().slice(0, 300);
  if (!name) return { status: "error", message: "Write who the key is for." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { status: "error", message: "That email address doesn't look right." };
  if (!isPlanId(plan)) return { status: "error", message: "Pick a plan." };
  if (!MONTHS.includes(months)) return { status: "error", message: "Pick how many months were paid." };

  const key = newApiKey();
  try {
    await insertKey({
      hash: hashKey(key),
      shown: shownPart(key),
      name,
      email,
      plan,
      active: true,
      createdAt: new Date(),
      paidUntil: months ? addMonths(new Date(), months) : null,
      lastUsedAt: null,
      ...(note ? { note } : {}),
    });
  } catch (error) {
    console.error("[api admin] couldn't save key", error);
    return { status: "error", message: "The key couldn't be saved. Is the database reachable?" };
  }
  revalidatePath("/admin/api");
  return { status: "made", key, name, at: Date.now() };
}

export async function setKeyActiveAction(id: string, active: boolean): Promise<void> {
  await assertAdmin();
  await updateKey(id, { active });
  revalidatePath("/admin/api");
}

/** Adds paid months from the later of today and the current end date. */
export async function extendKeyAction(id: string, currentEnd: string | null, months: number): Promise<void> {
  await assertAdmin();
  if (![1, 3, 6, 12].includes(months)) throw new Error("Bad months");
  const end = currentEnd ? new Date(currentEnd) : null;
  const from = end && end.getTime() > Date.now() ? end : new Date();
  await updateKey(id, { paidUntil: addMonths(from, months), active: true });
  revalidatePath("/admin/api");
}

export async function changePlanAction(id: string, plan: string): Promise<void> {
  await assertAdmin();
  if (!isPlanId(plan)) throw new Error("Bad plan");
  await updateKey(id, { plan });
  revalidatePath("/admin/api");
}

export async function deleteKeyAction(id: string): Promise<void> {
  await assertAdmin();
  await deleteKey(id);
  // AI apps signed in with this key lose access too.
  await revokeForKey(id).catch(() => {});
  revalidatePath("/admin/api");
}
