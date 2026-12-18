import type { NextRequest } from "next/server";
import { preflight } from "@/lib/api/guard";
import { SCOPE, okRedirectUri } from "@/lib/api/oauth";
import { oauthError, oauthJson } from "@/lib/api/oauth-http";
import { registerClient } from "@/lib/api/oauth-store";
import { isDatabaseConfigured } from "@/lib/mongodb";
import { isRateLimited } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-ip";

// RFC 7591 dynamic client registration: ChatGPT, claude.ai and other AI apps register themselves before the first
// sign-in. Open to anyone (as the MCP spec expects): registering gives no access by itself; a person still has to
// sign in to futels.com and allow the app, and the consent page shows the app's name and where it sends them back.

const METHODS = ["none", "client_secret_post", "client_secret_basic"] as const;

export async function POST(request: NextRequest) {
  const ip = await getClientIp();
  if (isRateLimited(`oauth-register:${ip}`, 20, 3_600_000)) return oauthError("invalid_request", "Too many registrations. Try again later.", 429);
  if (!isDatabaseConfigured()) return oauthError("temporarily_unavailable", "Sign-in is not available right now.", 503);

  let body: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (raw.length > 8000) return oauthError("invalid_client_metadata", "The registration is too large.");
    body = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("not an object");
  } catch {
    return oauthError("invalid_client_metadata", "Send the registration as a JSON object.");
  }

  const uris = body.redirect_uris;
  if (!Array.isArray(uris) || uris.length < 1 || uris.length > 10 || !uris.every(okRedirectUri)) {
    return oauthError("invalid_redirect_uri", "Give 1 to 10 redirect_uris: https addresses, or http on localhost, with no #fragment.");
  }
  const method = (body.token_endpoint_auth_method ?? "none") as string;
  if (!METHODS.includes(method as (typeof METHODS)[number])) return oauthError("invalid_client_metadata", `token_endpoint_auth_method must be one of: ${METHODS.join(", ")}.`);
  const grants = (body.grant_types ?? ["authorization_code", "refresh_token"]) as unknown;
  if (!Array.isArray(grants) || !grants.every((g) => g === "authorization_code" || g === "refresh_token")) {
    return oauthError("invalid_client_metadata", "Only the authorization_code and refresh_token grants are supported.");
  }
  const responseTypes = (body.response_types ?? ["code"]) as unknown;
  if (!Array.isArray(responseTypes) || !responseTypes.every((t) => t === "code")) return oauthError("invalid_client_metadata", "Only response_type code is supported.");
  const rawName = typeof body.client_name === "string" ? body.client_name : "";
  // Shown on the consent page: plain text, one line, short.
  const name = rawName.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "").replace(/\s+/g, " ").trim().slice(0, 80) || "An app";

  const client = await registerClient({ name, redirectUris: uris, authMethod: method as (typeof METHODS)[number] });
  return oauthJson(
    {
      client_id: client.id,
      ...(client.secret ? { client_secret: client.secret, client_secret_expires_at: 0 } : {}),
      client_id_issued_at: Math.floor(client.createdAt.getTime() / 1000),
      client_name: name,
      redirect_uris: uris,
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: method,
      scope: SCOPE,
    },
    201,
  );
}

export const OPTIONS = preflight;
