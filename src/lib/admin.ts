import "server-only";
import { notFound } from "next/navigation";
import { getCurrentUser, requireUser, type CurrentUser } from "./auth/session";

// Who may use the admin dashboard (/admin): accounts with a confirmed email address (any of the account's
// addresses) that is listed in ADMIN_EMAILS (set in Vercel; separated by commas, semicolons or spaces).
// Everyone else is told the page doesn't exist.

export function adminEmails(env: string | undefined = process.env.ADMIN_EMAILS): string[] {
  return (env ?? "")
    .split(/[\s,;]+/)
    .map((email) => email.replace(/^["'<]+|[>"']+$/g, "").toLowerCase())
    .filter((email) => email.includes("@"));
}

export function isAdmin(user: Pick<CurrentUser, "verifiedEmails"> | null, env?: string): boolean {
  if (!user) return false;
  const admins = adminEmails(env);
  return user.verifiedEmails.some((email) => admins.includes(email));
}

/** "fu***@gmail.com": enough to recognise an address in the logs, not to read it. */
const mask = (email: string) => email.replace(/^(.{0,2})[^@]*/, "$1***");

/** For admin pages: signed-out people go to the login, everyone else who isn't an admin gets "not found". */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (!isAdmin(user)) {
    // Why, in the server log (Vercel > Logs), so a setup mistake can be found.
    const unconfirmed = user.email && !user.verifiedEmails.includes(user.email.toLowerCase()) ? `; main address ${mask(user.email)} isn't confirmed` : "";
    console.warn(
      `[admin] turned away: ADMIN_EMAILS lists ${adminEmails().length} address(es); this account's confirmed addresses: ${user.verifiedEmails.map(mask).join(", ") || "none"}${unconfirmed}`,
    );
    notFound();
  }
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
