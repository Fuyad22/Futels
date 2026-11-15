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
  name: string;
  mfaEnabled: boolean;
  createdAt: Date;
};

const primaryEmail = (user: User) => user.primaryEmailAddress?.emailAddress ?? "";

function toCurrentUser(user: User): CurrentUser {
  const email = primaryEmail(user);
  const name = user.fullName?.trim() || user.firstName?.trim() || email.split("@")[0] || user.primaryPhoneNumber?.phoneNumber || "there";
  return { id: user.id, email, name, mfaEnabled: user.twoFactorEnabled, createdAt: new Date(user.createdAt) };
}

/** The signed-in user, or null. Memoised per request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const user = await currentUser();
  return user ? toCurrentUser(user) : null;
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

/** Only same-site paths: "/x" yes; "//evil.com" and "/\evil.com" no. */
export function safeNext(next: unknown, fallback = "/dashboard"): string {
  if (typeof next !== "string" || !next.startsWith("/")) return fallback;
  if (next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
