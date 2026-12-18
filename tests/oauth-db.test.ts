import { createHash } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

// The whole "Sign in with Futels" flow an AI app goes through, against a real MongoDB (TEST_MONGODB_URI, a throwaway
// database: it is dropped). The signed-in person and the request's host are stand-ins.
const uri = process.env.TEST_MONGODB_URI;
const O = "https://www.futels.com";

let signedIn: { id: string; email: string; verifiedEmails: string[]; name: string } | null = { id: "user_1", email: "dev@test.example", verifiedEmails: ["dev@test.example"], name: "Dev" };
vi.mock("@/lib/auth/session", () => ({ getCurrentUser: async () => signedIn, requireUser: async () => signedIn }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ host: "www.futels.com", "x-forwarded-proto": "https" }) }));
vi.mock("@/lib/admin", () => ({ signedInAdmin: async () => ({ id: "a" }), assertAdmin: async () => ({ id: "a" }) }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/request-ip", () => ({ getClientIp: async () => "203.0.113.9" }));

describe.skipIf(!uri)("Sign in with Futels (OAuth) with a database", async () => {
  process.env.MONGODB_URI = uri;
  process.env.MONGODB_DB = "futels_oauth_test";
  const { getDb } = await import("@/lib/mongodb");
  const { makeKeyAction, setKeyActiveAction } = await import("@/lib/api/admin-actions");
  const { allKeys } = await import("@/lib/api/store");
  const { consentAction } = await import("@/lib/api/oauth-actions");
  const register = await import("@/app/oauth/register/route");
  const token = await import("@/app/oauth/token/route");
  const revoke = await import("@/app/oauth/revoke/route");
  const mcp = await import("@/app/api/mcp/route");
  const prm = await import("@/app/.well-known/oauth-protected-resource/[[...rest]]/route");
  const asm = await import("@/app/.well-known/oauth-authorization-server/[[...rest]]/route");

  const verifier = "v".repeat(30) + "Abc-._~" + "9".repeat(20);
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const redirect = "https://claude.ai/api/mcp/auth_callback";
  const json = (path: string, body: unknown, headers: Record<string, string> = {}) =>
    new NextRequest(`${O}${path}`, { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json", ...headers } });
  const form = (path: string, body: Record<string, string>, headers: Record<string, string> = {}) =>
    new NextRequest(`${O}${path}`, { method: "POST", body: new URLSearchParams(body).toString(), headers: { "content-type": "application/x-www-form-urlencoded", ...headers } });
  const consent = (fields: Record<string, string>) => {
    const data = new FormData();
    for (const [k, v] of Object.entries(fields)) data.set(k, v);
    return consentAction(data);
  };

  let clientId = "";
  let keyId = "";
  let access = "";
  let refresh = "";

  beforeAll(async () => {
    await (await getDb()).dropDatabase();
    const data = new FormData();
    for (const [k, v] of Object.entries({ name: "Dev Co", email: "dev@test.example", plan: "starter", months: "1" })) data.set(k, v);
    await makeKeyAction({ status: "idle" }, data);
    keyId = (await allKeys())[0].id;
  });
  afterAll(async () => {
    await (await getDb()).dropDatabase();
  });

  it("an app without a token is told where to sign in", async () => {
    const response = await mcp.POST(json("/api/mcp", { jsonrpc: "2.0", id: 1, method: "initialize", params: {} }));
    expect(response.status).toBe(401);
    expect(response.headers.get("www-authenticate")).toContain(`${O}/.well-known/oauth-protected-resource/api/mcp`);
    const resource = await (await prm.GET(new NextRequest(`${O}/.well-known/oauth-protected-resource/api/mcp`))).json();
    expect(resource.resource).toBe(`${O}/api/mcp`);
    const server = await (await asm.GET(new NextRequest(`${O}/.well-known/oauth-authorization-server`))).json();
    expect(server.registration_endpoint).toBe(`${O}/oauth/register`);
  });

  it("the app registers itself", async () => {
    expect((await register.POST(json("/oauth/register", { redirect_uris: ["http://evil.example/cb"] }))).status).toBe(400);
    const response = await register.POST(json("/oauth/register", { client_name: "Claude", redirect_uris: [redirect], token_endpoint_auth_method: "none" }));
    expect(response.status).toBe(201);
    clientId = (await response.json()).client_id;
    expect(clientId).toMatch(/^ftc_/);
  });

  const request = () => ({ client_id: clientId, redirect_uri: redirect, response_type: "code", code_challenge: challenge, code_challenge_method: "S256", state: "xyz", resource: `${O}/api/mcp` });

  it("cancelling sends access_denied back to the app", async () => {
    const result = await consent({ ...request(), decision: "deny" });
    expect("url" in result && result.url).toMatch(/^https:\/\/claude\.ai\/api\/mcp\/auth_callback\?error=access_denied/);
  });

  it("someone else's key can't be picked", async () => {
    signedIn = { id: "user_2", email: "other@test.example", verifiedEmails: ["other@test.example"], name: "Other" };
    const result = await consent({ ...request(), decision: "allow", key: keyId });
    expect(result).toEqual({ error: "Pick one of your API keys." });
    signedIn = { id: "user_1", email: "dev@test.example", verifiedEmails: ["dev@test.example"], name: "Dev" };
  });

  it("allowing gives a code, which becomes tokens with the right PKCE verifier only once", async () => {
    const result = await consent({ ...request(), decision: "allow", key: keyId });
    if (!("url" in result)) throw new Error(result.error);
    const back = new URL(result.url);
    expect(back.searchParams.get("state")).toBe("xyz");
    expect(back.searchParams.get("iss")).toBe(O);
    const code = back.searchParams.get("code")!;

    const wrong = await token.POST(form("/oauth/token", { grant_type: "authorization_code", code, client_id: clientId, redirect_uri: redirect, code_verifier: "w".repeat(43) }));
    expect((await wrong.json()).error).toBe("invalid_grant");
    // The wrong verifier used the code up (codes are good once), so get a new one.
    const again = await consent({ ...request(), decision: "allow", key: keyId });
    const code2 = new URL((again as { url: string }).url).searchParams.get("code")!;
    const ok = await token.POST(form("/oauth/token", { grant_type: "authorization_code", code: code2, client_id: clientId, redirect_uri: redirect, code_verifier: verifier }));
    expect(ok.status).toBe(200);
    const tokens = await ok.json();
    expect(tokens.token_type).toBe("Bearer");
    access = tokens.access_token;
    refresh = tokens.refresh_token;
    const reused = await token.POST(form("/oauth/token", { grant_type: "authorization_code", code: code2, client_id: clientId, code_verifier: verifier }));
    expect((await reused.json()).error).toBe("invalid_grant");
  });

  it("the token works on the MCP server and counts against the key", async () => {
    const init = await mcp.POST(json("/api/mcp", { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } }, { authorization: `Bearer ${access}` }));
    expect(init.status).toBe(200);
    const call = await (await mcp.POST(json("/api/mcp", { jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "check_scam", arguments: { text: "send your OTP to bkash-help.top" } } }, { authorization: `Bearer ${access}` }))).json();
    expect(JSON.parse(call.result.content[0].text).verdict).toBe("dangerous");
    const usage = await (await getDb()).collection("api_usage").findOne({ keyId });
    expect(usage?.units).toBe(1);
  });

  it("refreshing gives a new pair and the old refresh token stops working", async () => {
    const r1 = await (await token.POST(form("/oauth/token", { grant_type: "refresh_token", refresh_token: refresh, client_id: clientId }))).json();
    expect(r1.access_token).toMatch(/^fto_at_/);
    const r2 = await (await token.POST(form("/oauth/token", { grant_type: "refresh_token", refresh_token: refresh, client_id: clientId }))).json();
    expect(r2.error).toBe("invalid_grant");
    access = r1.access_token;
    refresh = r1.refresh_token;
  });

  it("revoking ends the sign-in", async () => {
    expect((await revoke.POST(form("/oauth/revoke", { token: refresh, client_id: clientId }))).status).toBe(200);
    const after = await (await token.POST(form("/oauth/token", { grant_type: "refresh_token", refresh_token: refresh, client_id: clientId }))).json();
    expect(after.error).toBe("invalid_grant");
    const count = await (await getDb()).collection("oauth_tokens").countDocuments({ clientId });
    expect(count).toBe(0);
  });

  it("a turned-off key can't be refreshed", async () => {
    const result = await consent({ ...request(), decision: "allow", key: keyId });
    const code = new URL((result as { url: string }).url).searchParams.get("code")!;
    const t = await (await token.POST(form("/oauth/token", { grant_type: "authorization_code", code, client_id: clientId, code_verifier: verifier }))).json();
    await setKeyActiveAction(keyId, false);
    const r = await (await token.POST(form("/oauth/token", { grant_type: "refresh_token", refresh_token: t.refresh_token, client_id: clientId }))).json();
    expect(r.error).toBe("invalid_grant");
  });
});
