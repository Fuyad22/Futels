import "server-only";
import { getUserEmail } from "./auth/session";
import { canSendEmail, sendEmail, sendNotificationEmail } from "./email";
import type { ApprovalRequest } from "./types";

/** Emails the request's owner about what their client did (demo requests fall back to NOTIFY_EMAIL). */
export async function notifyOwner(request: ApprovalRequest, subject: string, html: string): Promise<void> {
  const ownerEmail = request.ownerId === "demo" ? null : await getUserEmail(request.ownerId);
  if (ownerEmail && canSendEmail()) {
    await sendEmail({ to: ownerEmail, subject, html, text: subject });
    return;
  }
  await sendNotificationEmail(subject, html);
}
