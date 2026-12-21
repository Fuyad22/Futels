import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

// OAuth 2.1 for the Futels AI connector (app/api/mcp), so ChatGPT, claude.ai and other AI apps can connect with a
// "Sign in with Futels" step instead of a pasted header. What the MCP authorization spec asks for:
//  - /.well-known/oauth-protected-resource  (RFC 9728): says /api/mcp is protected by this site's OAuth server
//  - /.well-known/oauth-authorization-server (RFC 8414): the addresses below
//  - /oauth/register  (RFC 7591): apps register themselves (open, as the spec expects)
//  - /oauth/authorize: the person signs in to futels.com, picks one of their paid API keys and allows the app
//  - /oauth/token: code + PKCE (S256 only) → a 1-hour access token and a 60-day refresh token (a new one each use)
// Tokens act for one API key: same plan, same daily units, and they stop when that key is turned off or deleted.
// Only hashes of codes, tokens and client secrets are stored.

/** The address the MCP server is known by: tokens are issued for it alone (RFC 8707). */
export const issuer = (origin: string) => origin.replace(/\/$/, "");
export const mcpResource = (origin: string) => `${issuer(origin)}/api/mcp`;

export const SCOPE = "futels";
export const ACCESS_TTL_S = 3600;
export const REFRESH_TTL_S = 60 * 86_400;
export const CODE_TTL_S = 600;

export function serverMetadata(origin: string) {
  const base = issuer(origin);
  return {
    issuer: base,
    authorization_endpoint: `${base}/oauth/authorize`,
    token_endpoint: `${base}/oauth/token`,
    registration_endpoint: `${base}/oauth/register`,
    revocation_endpoint: `${base}/oauth/revoke`,
    response_types_supported: ["code"],
    response_modes_supported: ["query"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none", "client_secret_post", "client_secret_basic"],
    revocation_endpoint_auth_methods_supported: ["none", "client_secret_post", "client_secret_basic"],
    scopes_supported: [SCOPE],
    authorization_response_iss_parameter_supported: true,
    service_documentation: `${base}/developers/docs#mcp`,
  };
}

export function resourceMetadata(origin: string) {
  return {
    resource: mcpResource(origin),
    authorization_servers: [issuer(origin)],
    scopes_supported: [SCOPE],
    bearer_methods_supported: ["header"],
    resource_name: "Futels",
    resource_documentation: `${issuer(origin)}/developers/docs#mcp`,
  };
}

/** What a 401 from /api/mcp says, so an AI app knows where to sign in. */
export const wwwAuthenticate = (origin: string, error?: "invalid_token") =>
  `Bearer realm="futels", resource_metadata="${issuer(origin)}/.well-known/oauth-protected-resource/api/mcp"${error ? `, error="${error}"` : ""}`;

const ALPHABET = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
export function randomToken(prefix: string, length: number): string {
  let out = "";
  while (out.length < length) for (const byte of randomBytes(length + 16)) if (byte < 248 && out.length < length) out += ALPHABET[byte % 62];
  return prefix + out;
}

export const hashSecret = (value: string) => createHash("sha256").update(value).digest("hex");
export const isOAuthToken = (value: string) => /^fto_at_[A-Za-z0-9]{40}$/.test(value);

export function sameSecret(given: string, hash: string): boolean {
  const a = Buffer.from(hashSecret(given), "hex");
  const b = Buffer.from(hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** PKCE S256: BASE64URL(SHA256(verifier)) must equal the challenge. Verifiers are 43-128 unreserved characters. */
export function pkceMatches(verifier: string, challenge: string): boolean {
  if (!/^[A-Za-z0-9\-._~]{43,128}$/.test(verifier)) return false;
  const made = createHash("sha256").update(verifier).digest("base64url");
  return made.length === challenge.length && timingSafeEqual(Buffer.from(made), Buffer.from(challenge));
}

/**
 * A redirect address an app may register: https anywhere, or http on the app's own computer (desktop apps), and
 * never with a #fragment. Private-use schemes (com.example.app:/cb) are allowed too, for native apps.
 */
export function okRedirectUri(raw: unknown): raw is string {
  if (typeof raw !== "string" || raw.length > 500) return false;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.hash) return false;
  if (url.protocol === "https:") return !url.username && !url.password;
  if (url.protocol === "http:") return ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  // Private-use schemes for native apps; never ones a browser runs code from.
  return /^[a-z][a-z0-9+.-]*\.[a-z0-9+.-]+:$/.test(url.protocol) && !["javascript:", "data:", "file:", "vbscript:"].includes(url.protocol);
}

/** The resource an app asked for, if any, must be this MCP server (trailing slash allowed). */
export const okResource = (resource: string | undefined, origin: string) =>
  !resource || resource.replace(/\/$/, "") === mcpResource(origin) || resource.replace(/\/$/, "") === issuer(origin);

/** Where the app gets sent back to after the person allows or refuses. */
export function backTo(redirectUri: string, params: Record<string, string | undefined>): string {
  const url = new URL(redirectUri);
  for (const [k, v] of Object.entries(params)) if (v !== undefined) url.searchParams.set(k, v);
  return url.toString();
}

export type AuthorizeRequest = {
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  state?: string;
  scope: string;
  resource?: string;
};

/**
 * Checks /oauth/authorize's query. Problems found before the redirect address is known to belong to the app are
 * shown on the page ("show"); later ones go back to the app as ?error= ("send").
 */
export function readAuthorize(
  q: Record<string, string | undefined>,
  client: { redirectUris: string[] } | null,
  origin: string,
): { ok: AuthorizeRequest } | { show: string } | { send: string } {
  if (!q.client_id || !client) return { show: "This app isn't registered with Futels. Try connecting again from the app." };
  const redirectUri = q.redirect_uri ?? (client.redirectUris.length === 1 ? client.redirectUris[0] : undefined);
  if (!redirectUri || !client.redirectUris.includes(redirectUri)) return { show: "The app sent a return address it didn't register. Try connecting again from the app." };
  const fail = (error: string, description: string) => ({ send: backTo(redirectUri, { error, error_description: description, state: q.state, iss: issuer(origin) }) });
  if (q.response_type !== "code") return fail("unsupported_response_type", "Only response_type=code is supported.");
  if (!q.code_challenge || !/^[A-Za-z0-9\-_]{43}$/.test(q.code_challenge)) return fail("invalid_request", "PKCE code_challenge (S256) is required.");
  if ((q.code_challenge_method ?? "") !== "S256") return fail("invalid_request", "code_challenge_method must be S256.");
  if (!okResource(q.resource, origin)) return fail("invalid_target", "Tokens are only issued for this site's MCP server.");
  if (q.state && q.state.length > 500) return fail("invalid_request", "state is too long.");
  return { ok: { clientId: q.client_id, redirectUri, codeChallenge: q.code_challenge, state: q.state, scope: SCOPE, resource: q.resource } };
}
