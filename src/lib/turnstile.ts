import "server-only";

// Cloudflare Turnstile: the "are you a person?" check on the forms (components/turnstile.tsx).
//
// Switched on by two environment variables (set them in Vercel, never in code or chat):
//   NEXT_PUBLIC_TURNSTILE_SITE_KEY  the widget's site key (goes to the browser; redeploy after setting it)
//   TURNSTILE_SECRET_KEY            the widget's secret key (server only)
// With either one missing the check is off, so local previews and tests work without Cloudflare keys
// (and a secret without a site key can't lock everyone out: no widget would ever send a token).
// TURNSTILE_VERIFY_URL overrides Cloudflare's address, e.g. a fake server in tests.

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/** Shown when the check fails (English; callers translate it). */
export const CAPTCHA_FAILED = "Please complete the verification and try again.";

export function turnstileEnabled(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() && process.env.TURNSTILE_SECRET_KEY?.trim());
}

/**
 * True if the form came from a person (or the check is switched off). A missing or refused token is false.
 * If Cloudflare itself can't be reached, or our own secret key is wrong, the form is let through and the
 * problem is logged: an outage or a setup mistake must not stop real people (the rate limits and bot
 * traps still apply).
 */
export async function verifyTurnstile(formData: FormData, ip?: string): Promise<boolean> {
  if (!turnstileEnabled()) return true;

  const token = formData.get("cf-turnstile-response");
  if (typeof token !== "string" || !token || token.length > 2048) return false;

  const body = new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY!.trim(), response: token });
  if (ip && ip !== "unknown") body.set("remoteip", ip);

  try {
    const response = await fetch(process.env.TURNSTILE_VERIFY_URL || VERIFY_URL, {
      method: "POST",
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    // Decided by Cloudflare's error codes, not the HTTP status: it answers 400 both for our wrong
    // secret (let through) and possibly for a junk token (refuse).
    const result = (await response.json().catch(() => null)) as { success?: boolean; "error-codes"?: string[] } | null;
    if (result?.success === true) return true;
    const codes = Array.isArray(result?.["error-codes"]) ? result["error-codes"] : [];
    if (codes.length === 0) {
      if (response.ok) return false;
      console.error("Turnstile: Cloudflare answered", response.status, "- letting the form through");
      return true;
    }
    if (codes.every((code) => code === "invalid-input-secret" || code === "missing-input-secret" || code === "internal-error")) {
      console.error("Turnstile: Cloudflare couldn't check the token (" + codes.join(", ") + ") - letting the form through");
      return true;
    }
    return false;
  } catch (error) {
    console.error("Turnstile: couldn't reach Cloudflare - letting the form through", error instanceof Error ? error.message : error);
    return true;
  }
}
