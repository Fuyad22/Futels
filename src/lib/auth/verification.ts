import "server-only";
import { headers } from "next/headers";
import { canSendEmail, escapeHtml, sendEmail } from "../email";
import { randomToken, sha256 } from "./crypto";
import { consumeEmailToken, findUserById, replaceEmailToken, updateUser } from "./store";

const LINK_HOURS = 24;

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

/**
 * Creates a fresh link (older ones stop working) and emails it.
 * Without Resend during local development, the link is printed to the server log instead.
 */
export async function sendVerificationEmail(user: { id: string; email: string; name: string }): Promise<boolean> {
  const token = randomToken();
  const now = new Date();
  await replaceEmailToken({
    tokenHash: sha256(token),
    userId: user.id,
    purpose: "verify-email",
    createdAt: now,
    expiresAt: new Date(now.getTime() + LINK_HOURS * 3_600_000),
  });
  const link = `${await appOrigin()}/verify-email/confirm?token=${token}`;

  if (!canSendEmail()) {
    if (process.env.NODE_ENV !== "production") {
      console.log(`\n[futels] Email verification link for ${user.email}:\n${link}\n`);
      return true;
    }
    return false;
  }

  const name = escapeHtml(user.name.split(" ")[0] || "there");
  return sendEmail({
    to: user.email,
    subject: "Confirm your email for Futels",
    text: `Hi ${user.name},\n\nConfirm your email address to finish setting up your Futels account:\n${link}\n\nThis link works once and expires in ${LINK_HOURS} hours. If you didn't create a Futels account, you can ignore this email.`,
    html: `<!doctype html><html><body style="margin:0;background:#f4f3f0;font-family:Arial,Helvetica,sans-serif;color:#121212">
<div style="max-width:480px;margin:0 auto;padding:40px 20px">
  <p style="font-size:22px;font-weight:bold;margin:0 0 28px">Futels</p>
  <div style="background:#ffffff;border-radius:16px;padding:32px">
    <p style="font-size:18px;font-weight:bold;margin:0 0 12px">Confirm your email</p>
    <p style="font-size:15px;line-height:1.6;color:#46454a;margin:0 0 24px">Hi ${name}, confirm this address to finish setting up your Futels account.</p>
    <a href="${link}" style="display:inline-block;background:#121212;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;padding:13px 22px;border-radius:999px">Confirm email</a>
    <p style="font-size:13px;line-height:1.6;color:#6b6a6e;margin:24px 0 0">This link works once and expires in ${LINK_HOURS} hours. If you didn't create a Futels account, you can ignore this email.</p>
  </div>
</div></body></html>`,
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
