import "server-only";
import { Resend } from "resend";

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.NOTIFY_EMAIL);
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendNotificationEmail(subject: string, html: string): Promise<void> {
  if (!isEmailConfigured()) return;

  const resend = new Resend(process.env.RESEND_API_KEY);
  const to = process.env.NOTIFY_EMAIL!;
  const from = process.env.EMAIL_FROM || "Futels <onboarding@resend.dev>";

  try {
    await resend.emails.send({ from, to, subject, html });
  } catch (error) {
    console.error("Failed to send notification email:", error);
  }
}
