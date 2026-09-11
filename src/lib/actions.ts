"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { insertApprovalRequest, updateApprovalStatus } from "./data";

function requireField(formData: FormData, field: string): string {
  const value = String(formData.get(field) ?? "").trim();
  if (!value) throw new Error(`${field} is required.`);
  return value;
}

export async function createApprovalRequestAction(formData: FormData) {
  const clientName = requireField(formData, "clientName");
  const clientEmail = requireField(formData, "clientEmail");
  const projectTitle = requireField(formData, "projectTitle");
  const deliverableLabel = requireField(formData, "deliverableLabel");
  const note = String(formData.get("note") ?? "").trim();
  const depositDollars = Number(formData.get("depositAmount"));

  if (!Number.isFinite(depositDollars) || depositDollars < 0) {
    throw new Error("Deposit amount must be a positive number.");
  }

  const request = await insertApprovalRequest({
    clientName,
    clientEmail,
    projectTitle,
    deliverableLabel,
    note,
    depositCents: Math.round(depositDollars * 100),
  });

  revalidatePath("/approvals");
  redirect(`/r/${request.token}`);
}

export async function approveRequestAction(formData: FormData) {
  const token = requireField(formData, "token");
  const clientNote = String(formData.get("clientNote") ?? "").trim();

  const updated = await updateApprovalStatus(
    token,
    "approved",
    clientNote || undefined
  );
  if (!updated) throw new Error("Request not found.");

  revalidatePath(`/r/${token}`);
  revalidatePath("/approvals");
}

export async function requestChangesAction(formData: FormData) {
  const token = requireField(formData, "token");
  const clientNote = requireField(formData, "clientNote");

  const updated = await updateApprovalStatus(
    token,
    "changes_requested",
    clientNote
  );
  if (!updated) throw new Error("Request not found.");

  revalidatePath(`/r/${token}`);
  revalidatePath("/approvals");
}
