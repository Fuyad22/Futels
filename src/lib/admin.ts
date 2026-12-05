import "server-only";
import { notFound } from "next/navigation";
import { getCurrentUser, requireUser, type CurrentUser } from "./auth/session";

// Who may use the admin dashboard (/admin): the accounts whose email addresses are listed in ADMIN_EMAILS
// (set in Vercel, comma-separated), and only once that address has been confirmed. Everyone else is told the
// page doesn't exist.

export function adminEmails(env: string | undefined = process.env.ADMIN_EMAILS): string[] {
  return (env ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdmin(user: Pick<CurrentUser, "email" | "emailVerified"> | null, env?: string): boolean {
  if (!user?.email || !user.emailVerified) return false;
  return adminEmails(env).includes(user.email.toLowerCase());
}

/** For admin pages: signed-out people go to the login, everyone else who isn't an admin gets "not found". */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (!isAdmin(user)) notFound();
  return user;
}

/** For admin actions that answer with a message: the signed-in admin, or null (signed out, or not an admin). */
export async function signedInAdmin(): Promise<CurrentUser | null> {
  const user = await getCurrentUser();
  return user && isAdmin(user) ? user : null;
}

/** For admin actions: throws unless an admin is signed in. */
export async function assertAdmin(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user)) throw new Error("Not allowed.");
  return user;
}
