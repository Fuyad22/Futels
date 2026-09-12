"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import {
  getApprovalRequestByToken,
  insertApprovalRequest,
  updateApprovalStatus,
} from "./data";
import { getStripe, isStripeConfigured } from "./stripe";
import { escapeHtml, sendNotificationEmail } from "./email";
import { getClientIp } from "./request-ip";
import { isRateLimited } from "./rate-limit";

const ACTION_LIMIT = 20;
const ACTION_WINDOW_MS = 60_000;

async function assertNotRateLimited(scope: string) {
  const ip = await getClientIp();
  if (isRateLimited(`${scope}:${ip}`, ACTION_LIMIT, ACTION_WINDOW_MS)) {
    throw new Error("Too many requests. Please try again in a minute.");
  }
}

const newRequestSchema = z.object({
  clientName: z.string().trim().min(1).max(100),
  clientEmail: z.string().trim().min(1).max(200).email(),
  projectTitle: z.string().trim().min(1).max(150),
  deliverableLabel: z.string().trim().min(1).max(200),
  note: z.string().trim().max(2000),
  depositAmount: z.coerce.number().min(0).max(1_000_000),
});

const tokenActionSchema = z.object({
  token: z.string().trim().min(1).max(100),
  clientNote: z.string().trim().max(2000),
});

export async function createApprovalRequestAction(formData: FormData) {
  await assertNotRateLimited("create-request");

  const parsed = newRequestSchema.safeParse({
    clientName: formData.get("clientName"),
    clientEmail: formData.get("clientEmail"),
    projectTitle: formData.get("projectTitle"),
    deliverableLabel: formData.get("deliverableLabel"),
    note: formData.get("note") ?? "",
    depositAmount: formData.get("depositAmount"),
  });
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Invalid request.");
  }
  const { clientName, clientEmail, projectTitle, deliverableLabel, note, depositAmount } =
    parsed.data;

  const request = await insertApprovalRequest({
    clientName,
    clientEmail,
    projectTitle,
    deliverableLabel,
    note,
    depositCents: Math.round(depositAmount * 100),
  });

  revalidatePath("/approvals");
  redirect(`/r/${request.token}`);
}

export async function approveRequestAction(formData: FormData) {
  await assertNotRateLimited("approve-request");

  const parsed = tokenActionSchema
    .pick({ token: true, clientNote: true })
    .safeParse({
      token: formData.get("token"),
      clientNote: formData.get("clientNote") ?? "",
    });
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Invalid request.");
  }
  const { token, clientNote } = parsed.data;

  if (isStripeConfigured()) {
    const request = await getApprovalRequestByToken(token);
    if (!request) throw new Error("Request not found.");

    if (clientNote) {
      await updateApprovalStatus(token, "awaiting_client", clientNote);
    }

    const headerList = await headers();
    const host = headerList.get("host");
    const protocol = host?.startsWith("localhost") ? "http" : "https";
    const origin = `${protocol}://${host}`;

    const stripe = getStripe();
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: { name: `Deposit — ${request.projectTitle}` },
            unit_amount: request.depositCents,
          },
          quantity: 1,
        },
      ],
      success_url: `${origin}/r/${token}?paid=1`,
      cancel_url: `${origin}/r/${token}`,
      metadata: { token },
    });

    if (!session.url) throw new Error("Stripe did not return a checkout URL.");
    redirect(session.url);
  }

  const updated = await updateApprovalStatus(
    token,
    "approved",
    clientNote || undefined
  );
  if (!updated) throw new Error("Request not found.");

  await sendNotificationEmail(
    `${updated.clientName} approved "${updated.projectTitle}"`,
    `<p><strong>${escapeHtml(updated.clientName)}</strong> approved <strong>${escapeHtml(updated.projectTitle)}</strong>.</p>` +
      (clientNote ? `<p>Note: ${escapeHtml(clientNote)}</p>` : "")
  );

  revalidatePath(`/r/${token}`);
  revalidatePath("/approvals");
}

export async function requestChangesAction(formData: FormData) {
  await assertNotRateLimited("request-changes");

  const parsed = tokenActionSchema.safeParse({
    token: formData.get("token"),
    clientNote: formData.get("clientNote"),
  });
  if (!parsed.success || !parsed.data.clientNote) {
    throw new Error("A note is required to request changes.");
  }
  const { token, clientNote } = parsed.data;

  const updated = await updateApprovalStatus(
    token,
    "changes_requested",
    clientNote
  );
  if (!updated) throw new Error("Request not found.");

  await sendNotificationEmail(
    `${updated.clientName} requested changes on "${updated.projectTitle}"`,
    `<p><strong>${escapeHtml(updated.clientName)}</strong> requested changes on <strong>${escapeHtml(updated.projectTitle)}</strong>.</p>` +
      `<p>Note: ${escapeHtml(clientNote)}</p>`
  );

  revalidatePath(`/r/${token}`);
  revalidatePath("/approvals");
}
