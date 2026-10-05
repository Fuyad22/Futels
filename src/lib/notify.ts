import "server-only";
import { findUserById } from "./auth/store";
import { canSendEmail, sendEmail, sendNotificationEmail } from "./email";
import type { ApprovalRequest } from "./types";

/** Emails the request's owner about what their client did (demo requests fall back to NOTIFY_EMAIL). */
export async function notifyOwner(request: ApprovalRequest, subject: string, html: string): Promise<void> {
  const owner = request.ownerId === "demo" ? null : await findUserById(request.ownerId).catch(() => null);
  if (owner && canSendEmail()) {
    await sendEmail({ to: owner.email, subject, html, text: subject });
    return;
  }
  await sendNotificationEmail(subject, html);
}
