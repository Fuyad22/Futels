"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getClientIp } from "../request-ip";
import { isRateLimited } from "../rate-limit";
import { decrypt, dummyPasswordHash, encrypt, hashPassword, sha256, verifyPassword } from "./crypto";
import { base32Encode, generateTotpSecret, verifyTotp } from "./totp";
import { accountsStatus, findUserByEmail, findUserById, insertUser, updateUser, type User } from "./store";
import {
  clearPendingMfa,
  createSession,
  endSession,
  getCurrentUser,
  getSessionUser,
  readPendingMfa,
  requireUser,
  safeNext,
  setPendingMfa,
} from "./session";
import { confirmEmailToken, sendVerificationEmail } from "./verification";

export type FormState = {
  error?: string;
  notice?: string;
  /** Shown once, right after they're created. */
  backupCodes?: string[];
  /** Echoed back so the form keeps what was typed after an error. */
  fields?: Record<string, string>;
};

const UNAVAILABLE = "Accounts aren't open yet. Leave your email on the homepage and we'll let you know.";

const email = z.string().trim().toLowerCase().min(1, "Enter your email address.").max(200).email("Enter a valid email address.");
const signupSchema = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(80, "That name is a bit long."),
  email,
  password: z.string().min(10, "Use at least 10 characters for your password.").max(128, "Use 128 characters or fewer."),
});

// ---------- backup codes: 10 single-use codes like "k3m9-x2qa", stored hashed
function newBackupCodes(): string[] {
  return Array.from({ length: 10 }, () => {
    const code = base32Encode(randomBytes(5)).toLowerCase();
    return `${code.slice(0, 4)}-${code.slice(4, 8)}`;
  });
}
const backupHash = (code: string) => sha256(code.toLowerCase().replace(/[^a-z2-7]/g, ""));

/** Accepts an authenticator code or an unused backup code. Returns the updated MFA state, or null. */
function checkSecondFactor(user: User, input: string): User["mfa"] | null {
  if (!user.mfa.secret) return null;
  const code = input.trim();
  if (/^\d{3}\s?\d{3}$/.test(code)) {
    const step = verifyTotp(decrypt(user.mfa.secret), code, { afterStep: user.mfa.lastStep });
    return step === null ? null : { ...user.mfa, lastStep: step };
  }
  const hash = backupHash(code);
  if (!user.mfa.backupCodes.includes(hash)) return null;
  return { ...user.mfa, backupCodes: user.mfa.backupCodes.filter((h) => h !== hash) };
}

// ---------- sign up / log in / log out
export async function signupAction(_previous: FormState, formData: FormData): Promise<FormState> {
  if (!accountsStatus().available) return { error: UNAVAILABLE };
  const fields = { name: String(formData.get("name") ?? ""), email: String(formData.get("email") ?? "") };

  if (isRateLimited(`signup:${await getClientIp()}`, 5, 10 * 60_000)) {
    return { error: "Too many sign-ups from this network. Try again in a few minutes.", fields };
  }
  const parsed = signupSchema.safeParse({ ...fields, password: formData.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form and try again.", fields };

  const now = new Date();
  const user: User = {
    id: crypto.randomUUID(),
    email: parsed.data.email,
    name: parsed.data.name,
    passwordHash: await hashPassword(parsed.data.password),
    emailVerifiedAt: null,
    mfa: { enabled: false, secret: null, pendingSecret: null, backupCodes: [], lastStep: -1 },
    createdAt: now,
    updatedAt: now,
  };
  if (!(await insertUser(user))) {
    return { error: "An account with this email already exists. Log in instead.", fields };
  }
  await createSession(user.id);
  await sendVerificationEmail(user);
  redirect("/verify-email");
}

export async function loginAction(_previous: FormState, formData: FormData): Promise<FormState> {
  if (!accountsStatus().available) return { error: UNAVAILABLE };
  const fields = { email: String(formData.get("email") ?? "") };
  const parsedEmail = email.safeParse(fields.email);
  const password = String(formData.get("password") ?? "").slice(0, 128);

  if (isRateLimited(`login:${await getClientIp()}`, 10, 60_000)) {
    return { error: "Too many attempts. Wait a minute and try again.", fields };
  }
  if (!parsedEmail.success || !password) return { error: "Enter your email and password.", fields };
  if (isRateLimited(`login-email:${parsedEmail.data}`, 8, 15 * 60_000)) {
    return { error: "Too many attempts for this account. Try again in 15 minutes.", fields };
  }

  const user = await findUserByEmail(parsedEmail.data);
  // Always run a hash check so response time doesn't reveal whether the email exists.
  const passwordOk = await verifyPassword(password, user?.passwordHash ?? (await dummyPasswordHash()));
  if (!user || !passwordOk) return { error: "Email or password is incorrect.", fields };

  const next = safeNext(formData.get("next"), "");
  if (user.mfa.enabled) {
    await setPendingMfa(user.id, next);
    redirect("/login/mfa");
  }
  await createSession(user.id);
  redirect(user.emailVerifiedAt ? next || "/dashboard" : "/verify-email");
}

export async function mfaLoginAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const pending = await readPendingMfa();
  if (!pending) redirect("/login");
  if (isRateLimited(`mfa:${pending.userId}`, 5, 5 * 60_000)) {
    return { error: "Too many tries. Wait five minutes, then try again." };
  }
  const user = await findUserById(pending.userId);
  if (!user?.mfa.enabled) redirect("/login");

  const mfa = checkSecondFactor(user, String(formData.get("code") ?? ""));
  if (!mfa) return { error: "That code didn't work. Use the newest code from your app, or a backup code." };

  await updateUser(user.id, { mfa });
  await clearPendingMfa();
  await createSession(user.id);
  redirect(user.emailVerifiedAt ? pending.next || "/dashboard" : "/verify-email");
}

export async function logoutAction(): Promise<void> {
  await endSession();
  redirect("/");
}

// ---------- email verification
export async function resendVerificationAction(): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.emailVerified) redirect("/dashboard");

  if (isRateLimited(`verify-resend:${user.id}`, 1, 60_000)) {
    return { error: "We just sent one. You can ask for another in a minute." };
  }
  if (isRateLimited(`verify-resend-hour:${user.id}`, 5, 3_600_000)) {
    return { error: "That's a lot of emails. Check your spam folder, or try again in an hour." };
  }
  const sent = await sendVerificationEmail(user);
  return sent
    ? { notice: `New link sent to ${user.email}. It expires in 24 hours.` }
    : { error: "We couldn't send the email just now. Try again shortly." };
}

export async function confirmEmailAction(_previous: FormState, formData: FormData): Promise<FormState> {
  if (isRateLimited(`verify-confirm:${await getClientIp()}`, 20, 60_000)) {
    return { error: "Too many tries. Wait a minute and try again." };
  }
  const userId = await confirmEmailToken(String(formData.get("token") ?? "").slice(0, 200));
  if (!userId) {
    return { error: "This link has expired or was already used. Log in and send yourself a new one." };
  }
  const current = await getCurrentUser();
  redirect(current?.id === userId ? "/dashboard?verified=1" : "/login?verified=1");
}

// ---------- two-factor settings (signed-in users)
async function signedInUser(): Promise<User> {
  await requireUser();
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

export async function startMfaSetupAction(): Promise<void> {
  const user = await signedInUser();
  if (!user.mfa.enabled) {
    await updateUser(user.id, { mfa: { ...user.mfa, pendingSecret: encrypt(generateTotpSecret()) } });
  }
  redirect("/dashboard/security");
}

export async function cancelMfaSetupAction(): Promise<void> {
  const user = await signedInUser();
  await updateUser(user.id, { mfa: { ...user.mfa, pendingSecret: null } });
  redirect("/dashboard/security");
}

export async function confirmMfaSetupAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const user = await signedInUser();
  if (isRateLimited(`mfa-manage:${user.id}`, 10, 5 * 60_000)) return { error: "Too many tries. Wait a few minutes." };
  if (user.mfa.enabled) return { notice: "Two-factor authentication is already on." };
  if (!user.mfa.pendingSecret) return { error: "Setup expired. Start again." };

  const step = verifyTotp(decrypt(user.mfa.pendingSecret), String(formData.get("code") ?? ""));
  if (step === null) {
    return { error: "That code didn't match. Check the app shows Futels and enter the newest code." };
  }
  const codes = newBackupCodes();
  await updateUser(user.id, {
    mfa: { enabled: true, secret: user.mfa.pendingSecret, pendingSecret: null, backupCodes: codes.map(backupHash), lastStep: step },
  });
  return { notice: "Two-factor authentication is on.", backupCodes: codes };
}

export async function regenerateBackupCodesAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const user = await signedInUser();
  if (isRateLimited(`mfa-manage:${user.id}`, 10, 5 * 60_000)) return { error: "Too many tries. Wait a few minutes." };
  const mfa = checkSecondFactor(user, String(formData.get("code") ?? ""));
  if (!mfa) return { error: "That code didn't work. Enter the newest code from your app." };
  const codes = newBackupCodes();
  await updateUser(user.id, { mfa: { ...mfa, backupCodes: codes.map(backupHash) } });
  return { notice: "New backup codes created. The old ones no longer work.", backupCodes: codes };
}

export async function disableMfaAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const user = await signedInUser();
  if (isRateLimited(`mfa-manage:${user.id}`, 10, 5 * 60_000)) return { error: "Too many tries. Wait a few minutes." };
  const passwordOk = await verifyPassword(String(formData.get("password") ?? "").slice(0, 128), user.passwordHash);
  const mfa = passwordOk ? checkSecondFactor(user, String(formData.get("code") ?? "")) : null;
  if (!mfa) return { error: "Your password or code isn't right." };
  await updateUser(user.id, {
    mfa: { enabled: false, secret: null, pendingSecret: null, backupCodes: [], lastStep: -1 },
  });
  redirect("/dashboard/security?mfa=off");
}
