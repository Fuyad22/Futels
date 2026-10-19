import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { randomToken, sha256, sign, unsign } from "./crypto";
import { accountsStatus, deleteSession, findSession, findUserById, insertSession, type User } from "./store";

// Database sessions: the cookie holds a random token, the database holds its
// sha256. proxy.ts only checks the cookie exists (cheap, optimistic); every page
// and action that touches data calls getCurrentUser()/requireUser() here.

export const SESSION_COOKIE = "futels_session";
export const MFA_PENDING_COOKIE = "futels_mfa";
const SESSION_DAYS = 30;
const MFA_PENDING_MINUTES = 10;

export type CurrentUser = {
  id: string;
  email: string;
  name: string;
  emailVerified: boolean;
  mfaEnabled: boolean;
  backupCodesLeft: number;
  mfaSetupPending: boolean;
  createdAt: Date;
};

const cookieOptions = (maxAge: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge,
});

export function toCurrentUser(user: User): CurrentUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    emailVerified: user.emailVerifiedAt !== null,
    mfaEnabled: user.mfa.enabled,
    backupCodesLeft: user.mfa.backupCodes.length,
    mfaSetupPending: !user.mfa.enabled && user.mfa.pendingSecret !== null,
    createdAt: user.createdAt,
  };
}

export async function createSession(userId: string): Promise<void> {
  const token = randomToken();
  const now = new Date();
  await insertSession({
    tokenHash: sha256(token),
    userId,
    createdAt: now,
    expiresAt: new Date(now.getTime() + SESSION_DAYS * 86_400_000),
  });
  (await cookies()).set(SESSION_COOKIE, token, cookieOptions(SESSION_DAYS * 86_400));
}

/** sha256 of this browser's session token (to keep it when signing out other devices). */
export async function currentSessionHash(): Promise<string | undefined> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? sha256(token) : undefined;
}

export async function endSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await deleteSession(sha256(token));
  store.delete(SESSION_COOKIE);
}

/** The full user record behind the session cookie, or null. Memoised per request. */
export const getSessionUser = cache(async (): Promise<User | null> => {
  // Read the cookie first, even when accounts are off: it keeps every page that
  // checks the session dynamic, instead of being frozen at build time.
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || !accountsStatus().available) return null;
  const session = await findSession(sha256(token));
  if (!session) return null;
  return findUserById(session.userId);
});

export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const user = await getSessionUser();
  return user ? toCurrentUser(user) : null;
});

/**
 * For pages and actions that need a signed-in user. Sends visitors to /login, and
 * (unless `verified: false`) users who haven't confirmed their email to /verify-email.
 */
export async function requireUser({ verified = true }: { verified?: boolean } = {}): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (verified && !user.emailVerified) redirect("/verify-email");
  return user;
}

// ---------- the step between "password correct" and "authenticator code correct"
export async function setPendingMfa(userId: string, next: string): Promise<void> {
  const expires = Date.now() + MFA_PENDING_MINUTES * 60_000;
  const value = sign(`${userId}|${expires}|${encodeURIComponent(next)}`);
  (await cookies()).set(MFA_PENDING_COOKIE, value, cookieOptions(MFA_PENDING_MINUTES * 60));
}

export async function readPendingMfa(): Promise<{ userId: string; next: string } | null> {
  const value = unsign((await cookies()).get(MFA_PENDING_COOKIE)?.value);
  if (!value) return null;
  const [userId, expires, next] = value.split("|");
  if (!userId || Number(expires) < Date.now()) return null;
  return { userId, next: decodeURIComponent(next ?? "") };
}

export async function clearPendingMfa(): Promise<void> {
  (await cookies()).delete(MFA_PENDING_COOKIE);
}

/** Only same-site paths: "/x" yes; "//evil.com" and "/\evil.com" no. */
export function safeNext(next: unknown, fallback = "/dashboard"): string {
  if (typeof next !== "string" || !next.startsWith("/")) return fallback;
  if (next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
