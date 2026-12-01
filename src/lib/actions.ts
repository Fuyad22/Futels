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
import { APPROVALS_LIVE } from "./products";
import { getClientIp } from "./request-ip";
import { isRateLimited } from "./rate-limit";
import { isDatabaseConfigured } from "./mongodb";
import { addToWaitlist } from "./waitlist";
import { saveInquiry } from "./inquiries";
import { CONTACT_TOPICS, FORMSPREE_ENDPOINT, isContactTopic, type ContactTopic } from "./contact-topics";
import { translator } from "./i18n";
import { verifyTurnstile } from "./turnstile";

const ACTION_LIMIT = 20;
const ACTION_WINDOW_MS = 60_000;
const CAPTCHA_FAILED = "Please complete the verification and try again.";

async function assertNotRateLimited(scope: string) {
  const ip = await getClientIp();
  if (isRateLimited(`${scope}:${ip}`, ACTION_LIMIT, ACTION_WINDOW_MS)) {
    throw new Error("Too many requests. Please try again in a minute.");
  }
}

async function assertPassedCaptcha(formData: FormData) {
  if (!(await verifyTurnstile(formData, await getClientIp()))) throw new Error(CAPTCHA_FAILED);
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
  if (!APPROVALS_LIVE) throw new Error("Client approvals isn't available yet.");
  await assertNotRateLimited("create-request");
  await assertPassedCaptcha(formData);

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
  await assertPassedCaptcha(formData);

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
  await assertPassedCaptcha(formData);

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
  const t = translator(formData.get("lang") === "bn" ? "bn" : "en");
  const ip = await getClientIp();
  if (isRateLimited(`waitlist:${ip}`, 5, ACTION_WINDOW_MS)) {
    return { status: "error", message: t("Too many tries. Please wait a minute and try again.") };
  }

  // Hidden honeypot field: people never see it, form-filling bots do.
  if (formData.get("company")) return { status: "joined" };
  if (!(await verifyTurnstile(formData, ip))) return { status: "error", message: t(CAPTCHA_FAILED) };

  const parsed = waitlistEmailSchema.safeParse(formData.get("email"));
  if (!parsed.success) {
    return { status: "error", message: t("That email doesn't look right. Mind checking it?") };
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
      message: t("Something went wrong on our side. Please try again, or email support@futels.tech."),
    };
  }
  // Same answer for new and existing emails, so the form can't be used to
  // check who's on the list.
  return { status: "joined" };
}

export type ContactValues = { name: string; email: string; topic: string; organization: string; message: string };

export type ContactState =
  | { status: "idle" }
  | { status: "sent" }
  // `values` refills the form (React clears it after every submit); `at` remounts it.
  | { status: "error"; message: string; values: ContactValues; at: number }
  | { status: "fallback"; subject: string; body: string };

const contactSchema = z.object({
  name: z.string().trim().min(1, "Please tell us your name.").max(100, "That name is too long."),
  email: z.string().trim().toLowerCase().max(200).email("That email doesn't look right. Mind checking it?"),
  topic: z.string().refine(isContactTopic, "Please pick what your message is about."),
  organization: z.string().trim().max(150, "That business name is too long."),
  message: z
    .string()
    .trim()
    .min(10, "Please write a little more so we can help.")
    .max(5000, "Please keep your message under 5,000 characters."),
});

// Contact messages also go to Formspree. Normally the visitor's browser sends that copy
// (components/contact-form.tsx), because Formspree files posts from a server as spam; this is
// only the fallback when the page's JavaScript didn't run. FORMSPREE_ENDPOINT overrides the
// address, e.g. a fake server in tests.
const FORMSPREE_URL = process.env.FORMSPREE_ENDPOINT ?? FORMSPREE_ENDPOINT;

async function sendToFormspree(fields: { name: string; email: string; topic: string; organization: string; message: string }) {
  try {
    const response = await fetch(FORMSPREE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        name: fields.name,
        email: fields.email,
        about: fields.topic,
        business: fields.organization || undefined,
        message: fields.message,
        _replyto: fields.email,
        _subject: `futels.com: ${fields.topic} (${fields.name})`,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) console.error("Formspree refused the contact message", response.status, await response.text().catch(() => ""));
    return response.ok;
  } catch (error) {
    console.error("Sending the contact message to Formspree failed", error);
    return false;
  }
}

export async function sendContactAction(_previous: ContactState, formData: FormData): Promise<ContactState> {
  const field = (key: string) => {
    const value = formData.get(key);
    return typeof value === "string" ? value.slice(0, 6000) : "";
  };
  const values: ContactValues = {
    name: field("name"),
    email: field("email"),
    topic: field("topic"),
    organization: field("organization"),
    message: field("message"),
  };
  const t = translator(formData.get("lang") === "bn" ? "bn" : "en");
  const fail = (message: string): ContactState => ({ status: "error", message: t(message), values, at: Date.now() });

  const ip = await getClientIp();
  if (isRateLimited(`contact:${ip}`, 5, ACTION_WINDOW_MS)) {
    return fail("Too many messages. Please wait a minute and try again.");
  }

  // Hidden honeypot field: people never see it, form-filling bots do.
  if (formData.get("website")) return { status: "sent" };
  if (!(await verifyTurnstile(formData, ip))) return fail(CAPTCHA_FAILED);

  const parsed = contactSchema.safeParse(values);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Please check the form and try again.");
  }
  const { name, email, organization, message } = parsed.data;
  const topic = parsed.data.topic as ContactTopic;
  const topicLabel = CONTACT_TOPICS[topic];

  const html =
    `<p><strong>${escapeHtml(name)}</strong> (${escapeHtml(email)}) sent a message from futels.com/contact.</p>` +
    `<p><strong>About:</strong> ${escapeHtml(topicLabel)}</p>` +
    (organization ? `<p><strong>Business:</strong> ${escapeHtml(organization)}</p>` : "") +
    `<p style="white-space:pre-wrap">${escapeHtml(message)}</p>`;
  const subject = `New message: ${topicLabel}`;

  let saved = false;
  if (isDatabaseConfigured()) {
    try {
      await saveInquiry({ name, email, topic, organization, message });
      saved = true;
    } catch (error) {
      console.error("Saving contact message failed", error);
    }
  }
  const [emailed, forwarded] = await Promise.all([
    sendNotificationEmail(subject, html, email),
    formData.get("formspree") === "browser"
      ? Promise.resolve(false)
      : sendToFormspree({ name, email, topic: topicLabel, organization, message }),
  ]);

  if (saved || emailed || forwarded) return { status: "sent" };

  // Nowhere to deliver it (e.g. a local preview, or both services down): hand the
  // visitor a prefilled email instead of losing what they wrote.
  return {
    status: "fallback",
    subject: `${topicLabel} — ${name}`,
    body: `${message}\n\n${name}${organization ? `, ${organization}` : ""}\n${email}`,
  };
}
