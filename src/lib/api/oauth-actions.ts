"use server";

import { getCurrentUser } from "@/lib/auth/session";
import { backTo, issuer } from "./oauth";
import { checkConsent } from "./oauth-consent";
import { makeCode } from "./oauth-store";

// The consent page's buttons (app/oauth/authorize). Everything is checked again here, from the same query the page
// showed, so a changed hidden field can't widen what is allowed. Returns where to send the browser next; the page
// navigates there itself (a form-posted redirect to another site would be blocked by this site's form-action policy).

const FIELDS = ["client_id", "redirect_uri", "response_type", "code_challenge", "code_challenge_method", "state", "scope", "resource"];

export async function consentAction(formData: FormData): Promise<{ url: string } | { error: string }> {
  const user = await getCurrentUser();
  if (!user) return { error: "You were signed out. Reload the page and sign in again." };
  const query = Object.fromEntries(FIELDS.map((f) => [f, typeof formData.get(f) === "string" ? (formData.get(f) as string) : undefined]));
  const check = await checkConsent(query, user);
  if (check.kind === "show") return { error: check.message };
  if (check.kind === "send") return { url: check.url };
  const { request, origin, keys } = check;

  if (formData.get("decision") !== "allow") {
    return { url: backTo(request.redirectUri, { error: "access_denied", error_description: "The person didn't allow access.", state: request.state, iss: issuer(origin) }) };
  }
  const key = keys.find((k) => k.id === formData.get("key"));
  if (!key) return { error: "Pick one of your API keys." };
  const code = await makeCode({ clientId: request.clientId, redirectUri: request.redirectUri, codeChallenge: request.codeChallenge, keyId: key.id, userId: user.id, scope: request.scope });
  return { url: backTo(request.redirectUri, { code, state: request.state, iss: issuer(origin) }) };
}
