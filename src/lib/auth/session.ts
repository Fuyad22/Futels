import "server-only";
import { cache } from "react";
import { auth, clerkClient, currentUser } from "@clerk/nextjs/server";
import type { User } from "@clerk/nextjs/server";

// Accounts are Clerk's: one Futels login for futels.com and the apps served under it
// (Futels Education, Futels AI). proxy.ts sends signed-out visitors away from the
// private pages; every page and action that touches data still calls
// getCurrentUser()/requireUser() here.

export type CurrentUser = {
  id: string;
  /** Empty for an account made with a phone number only. */
  email: string;
  /** Every address on the account that has been confirmed (by a code, or by Google), in small letters. */
  verifiedEmails: string[];
  name: string;
  mfaEnabled: boolean;
  createdAt: Date;
};

const primaryEmail = (user: User) => user.primaryEmailAddress?.emailAddress ?? "";

function toCurrentUser(user: User): CurrentUser {
  const email = primaryEmail(user);
  const name = user.fullName?.trim() || user.firstName?.trim() || email.split("@")[0] || user.primaryPhoneNumber?.phoneNumber || "there";
  const verifiedEmails = user.emailAddresses
    .filter((address) => address.verification?.status === "verified")
    .map((address) => address.emailAddress.toLowerCase());
  return { id: user.id, email, verifiedEmails, name, mfaEnabled: user.twoFactorEnabled, createdAt: new Date(user.createdAt) };
}

// currentUser() asks Clerk's servers for the account on every page, which is the slow part of opening the
// dashboard. The answer is kept for a short while (per server instance), so moving between signed-in pages
// doesn't wait for Clerk each time. The session itself is still checked on every request by auth().
const RECENT_MS = 60_000;
const recent = new Map<string, { user: CurrentUser; at: number }>();

/** After a change to the account (two-step login turned on or off), read it fresh next time. */
export function forgetCurrentUser(userId: string) {
  recent.delete(userId);
}

/** The signed-in user, or null. Memoised per request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const { userId } = await auth();
  if (!userId) return null;
  const hit = recent.get(userId);
  if (hit && Date.now() - hit.at < RECENT_MS) return hit.user;
  const user = await currentUser();
  if (!user) return null;
  const current = toCurrentUser(user);
  if (recent.size > 500) recent.clear();
  recent.set(userId, { user: current, at: Date.now() });
  return current;
});

/** For pages and actions that need a signed-in user; others are sent to /login and back. */
export async function requireUser(): Promise<CurrentUser> {
  // Timing only (no personal data), to find out where a slow dashboard spends its time.
  const t0 = Date.now();
  const { userId, redirectToSignIn } = await auth();
  const t1 = Date.now();
  if (!userId) return redirectToSignIn();
  const user = await getCurrentUser();
  console.log(`[auth-timing] auth=${t1 - t0}ms currentUser=${Date.now() - t1}ms`);
  if (!user) return redirectToSignIn();
  return user;
}

/** Any account's email address (for notifying a request's owner), or null. */
export async function getUserEmail(userId: string): Promise<string | null> {
  try {
    const user = await (await clerkClient()).users.getUser(userId);
    return primaryEmail(user) || null;
  } catch {
    return null;
  }
}

/**
 * Only same-site paths: "/x" yes; "//evil.com" and "/\\evil.com" no. The address is read the way a browser reads
 * it, because browsers drop tabs and line breaks: "/<tab>/evil.com" would open evil.com.
 */
export function safeNext(next: unknown, fallback = "/dashboard"): string {
  if (typeof next !== "string" || !next.startsWith("/")) return fallback;
  const here = "https://www.futels.com";
  let url: URL;
  try {
    url = new URL(next, here);
  } catch {
    return fallback;
  }
  const path = url.pathname + url.search + url.hash;
  return url.origin !== here || path.startsWith("//") ? fallback : path;
}
