import "server-only";
import { Resend } from "resend";

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.NOTIFY_EMAIL);
}

/** True when emails can go out to any address (verification links, owner notifications). */
export function canSendEmail(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Sends one email through Resend. Returns false (and logs) when it couldn't be sent. */
export async function sendEmail({
  to,
  subject,
  html,
  text,
  replyTo,
  headers,
}: {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** Where replies go, e.g. the visitor who filled in the contact form. */
  replyTo?: string;
  /** Extra mail headers, e.g. List-Unsubscribe. */
  headers?: Record<string, string>;
}): Promise<boolean> {
  if (!canSendEmail()) return false;
  const resend = new Resend(process.env.RESEND_API_KEY);
  const from = process.env.EMAIL_FROM || "Futels <onboarding@resend.dev>";
  try {
    const { error } = await resend.emails.send({ from, to, subject, html, text, ...(replyTo ? { replyTo } : {}), ...(headers ? { headers } : {}) });
    if (error) {
      console.error("Resend rejected the email:", error);
      return false;
    }
    return true;
  } catch (error) {
    console.error("Failed to send email:", error);
    return false;
  }
}

export async function sendNotificationEmail(subject: string, html: string, replyTo?: string): Promise<boolean> {
  if (!isEmailConfigured()) return false;
  return sendEmail({ to: process.env.NOTIFY_EMAIL!, subject, html, text: subject, replyTo });
}
