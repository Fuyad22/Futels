import type { NextRequest } from "next/server";
import { preflight } from "@/lib/api/guard";
import { pkceMatches, sameSecret } from "@/lib/api/oauth";
import { clientCredentials, oauthError, oauthJson, readForm } from "@/lib/api/oauth-http";
import { findClient, issueTokens, takeCode, takeRefresh, type OAuthClient } from "@/lib/api/oauth-store";
import { findKeyById } from "@/lib/api/store";
import { isDatabaseConfigured } from "@/lib/mongodb";
import { isRateLimited } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-ip";

// The OAuth token endpoint (lib/api/oauth.ts): a one-time code plus its PKCE verifier, or a refresh token, for a
// new access token (1 hour) and refresh token (60 days, good once).

function checkClient(client: OAuthClient | null, secret: string | undefined, basic: boolean): string | null {
  if (!client) return "Unknown client.";
  if (client.authMethod === "none") return null;
  if (!secret || !client.secretHash || !sameSecret(secret, client.secretHash)) return "Wrong client secret.";
  if ((client.authMethod === "client_secret_basic") !== basic) return "Send the client secret the way the app registered.";
  return null;
}

export async function POST(request: NextRequest) {
  const ip = await getClientIp();
  if (isRateLimited(`oauth-token:${ip}`, 60, 60_000)) return oauthError("invalid_request", "Too many requests. Try again in a minute.", 429);
  if (!isDatabaseConfigured()) return oauthError("temporarily_unavailable", "Sign-in is not available right now.", 503);
  const form = await readForm(request);
  if (!form) return oauthError("invalid_request", "Send the request as a form.");

  const { id, secret, basic } = clientCredentials(request, form);
  if (!id) return oauthError("invalid_client", "client_id is required.", 401);
  const client = await findClient(id);
  const problem = checkClient(client, secret, basic);
  if (problem) return oauthError("invalid_client", problem, 401, basic ? { "WWW-Authenticate": 'Basic realm="futels"' } : {});

  if (form.grant_type === "authorization_code") {
    if (!form.code || !form.code_verifier) return oauthError("invalid_request", "code and code_verifier are required.");
    const code = await takeCode(form.code);
    if (!code || code.clientId !== client!.id) return oauthError("invalid_grant", "This code is unknown, used or expired.");
    if (form.redirect_uri && form.redirect_uri !== code.redirectUri) return oauthError("invalid_grant", "redirect_uri doesn't match the sign-in.");
    if (!pkceMatches(form.code_verifier, code.codeChallenge)) return oauthError("invalid_grant", "The PKCE code_verifier doesn't match.");
    return oauthJson(await issueTokens({ clientId: code.clientId, keyId: code.keyId, userId: code.userId, scope: code.scope }));
  }

  if (form.grant_type === "refresh_token") {
    if (!form.refresh_token) return oauthError("invalid_request", "refresh_token is required.");
    const old = await takeRefresh(form.refresh_token, client!.id);
    if (!old) return oauthError("invalid_grant", "This refresh token is unknown, used or expired. Sign in again.");
    // A key that was deleted or turned off ends the sign-in.
    const key = await findKeyById(old.keyId);
    if (!key || !key.active) return oauthError("invalid_grant", "The API key behind this sign-in is no longer active.");
    return oauthJson(await issueTokens({ clientId: old.clientId, keyId: old.keyId, userId: old.userId, scope: old.scope }));
  }

  return oauthError("unsupported_grant_type", "grant_type must be authorization_code or refresh_token.");
}

export const OPTIONS = preflight;
