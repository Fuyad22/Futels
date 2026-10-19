import "server-only";
import { headers } from "next/headers";
import { canSendEmail, escapeHtml, sendEmail } from "../email";
import { randomToken, sha256 } from "./crypto";
import {
  changeUserEmail,
  consumeEmailToken,
  findUserById,
  replaceEmailToken,
  updateUser,
  type EmailToken,
} from "./store";

// Account emails: one-time links (verify email, reset password, confirm a new
// address) and security notices. Without Resend during local development, they
// are printed to the server log instead.

// Email links must never trust the request's Host header in production, or a
// forged header could point a victim's link at someone else's site.
async function appOrigin(): Promise<string> {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  if (process.env.NODE_ENV === "production" && process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  const list = await headers();
  const host = list.get("x-forwarded-host") ?? list.get("host") ?? "localhost:3000";
  const proto = list.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

type Mail = { to: string; subject: string; heading: string; body: string; button?: { label: string; href: string }; footnote?: string };

function render({ heading, body, button, footnote }: Mail): string {
  return `<!doctype html><html><body style="margin:0;background:#f4f3f0;font-family:Arial,Helvetica,sans-serif;color:#121212">
<div style="max-width:480px;margin:0 auto;padding:40px 20px">
  <p style="font-size:22px;font-weight:bold;margin:0 0 28px">Futels</p>
  <div style="background:#ffffff;border-radius:16px;padding:32px">
    <p style="font-size:18px;font-weight:bold;margin:0 0 12px">${escapeHtml(heading)}</p>
    <p style="font-size:15px;line-height:1.6;color:#46454a;margin:0 0 24px">${escapeHtml(body)}</p>
    ${button ? `<a href="${button.href}" style="display:inline-block;background:#121212;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;padding:13px 22px;border-radius:999px">${escapeHtml(button.label)}</a>` : ""}
    ${footnote ? `<p style="font-size:13px;line-height:1.6;color:#6b6a6e;margin:24px 0 0">${escapeHtml(footnote)}</p>` : ""}
  </div>
</div></body></html>`;
}

async function deliver(mail: Mail): Promise<boolean> {
  if (!canSendEmail()) {
    if (process.env.NODE_ENV !== "production") {
      console.log(`\n[futels] Email to ${mail.to}: ${mail.subject}${mail.button ? `\n${mail.button.href}` : ""}\n`);
      return true;
    }
    return false;
  }
  const text = [mail.heading, "", mail.body, mail.button ? `\n${mail.button.label}: ${mail.button.href}` : "", mail.footnote ? `\n${mail.footnote}` : ""].join("\n");
  return sendEmail({ to: mail.to, subject: mail.subject, html: render(mail), text });
}

const firstName = (name: string) => name.trim().split(/\s+/)[0] || "there";

/** Creates a fresh one-time link (any older link of the same kind stops working). */
async function issueLink(userId: string, purpose: EmailToken["purpose"], path: string, hours: number, newEmail?: string) {
  const token = randomToken();
  const now = new Date();
  await replaceEmailToken({
    tokenHash: sha256(token),
    userId,
    purpose,
    newEmail,
    createdAt: now,
    expiresAt: new Date(now.getTime() + hours * 3_600_000),
  });
  return `${await appOrigin()}${path}?token=${token}`;
}

// ---------- verify email (24 hours)
export async function sendVerificationEmail(user: { id: string; email: string; name: string }): Promise<boolean> {
  const link = await issueLink(user.id, "verify-email", "/verify-email/confirm", 24);
  return deliver({
    to: user.email,
    subject: "Confirm your email for Futels",
    heading: "Confirm your email",
    body: `Hi ${firstName(user.name)}, confirm this address to finish setting up your Futels account.`,
    button: { label: "Confirm email", href: link },
    footnote: "This link works once and expires in 24 hours. If you didn't create a Futels account, you can ignore this email.",
  });
}

/** Marks the email verified if the token is valid. Returns the user's id, or null. */
export async function confirmEmailToken(token: string): Promise<string | null> {
  const record = await consumeEmailToken(sha256(token), "verify-email");
  if (!record) return null;
  const user = await findUserById(record.userId);
  if (!user) return null;
  if (!user.emailVerifiedAt) await updateUser(user.id, { emailVerifiedAt: new Date() });
  return user.id;
}

// ---------- reset password (1 hour)
export async function sendPasswordResetEmail(user: { id: string; email: string; name: string }): Promise<boolean> {
  const link = await issueLink(user.id, "reset-password", "/reset-password", 1);
  return deliver({
    to: user.email,
    subject: "Reset your Futels password",
    heading: "Reset your password",
    body: `Hi ${firstName(user.name)}, someone (hopefully you) asked to reset the password for your Futels account.`,
    button: { label: "Choose a new password", href: link },
    footnote: "This link works once and expires in 1 hour. If you didn't ask for this, ignore this email; your password stays the same.",
  });
}

// ---------- change email (24 hours, link goes to the new address)
export async function sendEmailChangeLink(user: { id: string; name: string }, newEmail: string): Promise<boolean> {
  const link = await issueLink(user.id, "change-email", "/verify-email/change", 24, newEmail);
  return deliver({
    to: newEmail,
    subject: "Confirm your new email for Futels",
    heading: "Confirm your new email",
    body: `Hi ${firstName(user.name)}, confirm this address to make it the email for your Futels account.`,
    button: { label: "Confirm new email", href: link },
    footnote: "This link works once and expires in 24 hours. If you didn't ask for this, you can ignore this email.",
  });
}

/** Switches the account to the confirmed address and tells the old one. */
export async function confirmEmailChange(token: string): Promise<{ userId: string } | "taken" | null> {
  const record = await consumeEmailToken(sha256(token), "change-email");
  if (!record?.newEmail) return null;
  const user = await findUserById(record.userId);
  if (!user) return null;
  const oldEmail = user.email;
  if (!(await changeUserEmail(user.id, record.newEmail))) return "taken";
  await updateUser(user.id, { emailVerifiedAt: new Date() });
  await sendSecurityNotice(
    { email: oldEmail, name: user.name },
    "Your Futels email was changed",
    `the email for your Futels account was changed to ${record.newEmail}. If this wasn't you, reply to this email or write to hello@futels.com right away.`
  );
  return { userId: user.id };
}

// ---------- security notices (no link)
export async function sendSecurityNotice(user: { email: string; name: string }, subject: string, message: string): Promise<void> {
  await deliver({
    to: user.email,
    subject,
    heading: subject,
    body: `Hi ${firstName(user.name)}, ${message}`,
    footnote: "You're getting this because it's about the security of your Futels account.",
  });
}
