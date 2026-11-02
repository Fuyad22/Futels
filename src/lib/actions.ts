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
import { notifyOwner } from "./notify";
import { requireUser } from "./auth/session";
import { getClientIp } from "./request-ip";
import { isRateLimited } from "./rate-limit";
import { isDatabaseConfigured } from "./mongodb";
import { addToWaitlist } from "./waitlist";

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
  const user = await requireUser();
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
    ownerId: user.id,
    senderName: user.name,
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

  await notifyOwner(
    updated,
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

  await notifyOwner(
    updated,
    `${updated.clientName} requested changes on "${updated.projectTitle}"`,
    `<p><strong>${escapeHtml(updated.clientName)}</strong> requested changes on <strong>${escapeHtml(updated.projectTitle)}</strong>.</p>` +
      `<p>Note: ${escapeHtml(clientNote)}</p>`
  );

  revalidatePath(`/r/${token}`);
  revalidatePath("/approvals");
}

export type WaitlistState =
  | { status: "idle" }
  | { status: "joined" }
  | { status: "error"; message: string }
  | { status: "fallback"; email: string };

const waitlistEmailSchema = z.string().trim().toLowerCase().min(1).max(200).email();

export async function joinWaitlistAction(
  _previous: WaitlistState,
  formData: FormData
): Promise<WaitlistState> {
  const ip = await getClientIp();
  if (isRateLimited(`waitlist:${ip}`, 5, ACTION_WINDOW_MS)) {
    return { status: "error", message: "Too many tries. Please wait a minute and try again." };
  }

  // Hidden honeypot field: people never see it, form-filling bots do.
  if (formData.get("company")) return { status: "joined" };

  const parsed = waitlistEmailSchema.safeParse(formData.get("email"));
  if (!parsed.success) {
    return { status: "error", message: "That email doesn't look right. Mind checking it?" };
  }
  const email = parsed.data;

  // No database yet (e.g. a local preview): the form falls back to email.
  if (!isDatabaseConfigured()) return { status: "fallback", email };

  try {
    const result = await addToWaitlist(email, "homepage");
    if (result === "added") {
      await sendNotificationEmail(
        "New early-access signup",
        `<p><strong>${escapeHtml(email)}</strong> joined the Futels early-access list.</p>`
      );
    }
  } catch (error) {
    console.error("Waitlist signup failed", error);
    return {
      status: "error",
      message: "Something went wrong on our side. Please try again, or email support@futels.tech.",
    };
  }
  // Same answer for new and existing emails, so the form can't be used to
  // check who's on the list.
  return { status: "joined" };
}
