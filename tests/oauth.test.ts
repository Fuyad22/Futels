import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { backTo, okRedirectUri, okResource, pkceMatches, readAuthorize, serverMetadata, wwwAuthenticate } from "@/lib/api/oauth";

const O = "https://www.futels.com";
const verifier = "a".repeat(20) + "-._~" + "B".repeat(30);
const challenge = createHash("sha256").update(verifier).digest("base64url");

describe("OAuth helpers", () => {
  it("PKCE S256", () => {
    expect(pkceMatches(verifier, challenge)).toBe(true);
    expect(pkceMatches(verifier + "x", challenge)).toBe(false);
    expect(pkceMatches("short", challenge)).toBe(false);
  });
  it("redirect addresses", () => {
    expect(okRedirectUri("https://chatgpt.com/connector_platform_oauth_redirect")).toBe(true);
    expect(okRedirectUri("https://claude.ai/api/mcp/auth_callback")).toBe(true);
    expect(okRedirectUri("http://localhost:6274/oauth/callback")).toBe(true);
    expect(okRedirectUri("http://evil.example/cb")).toBe(false);
    expect(okRedirectUri("https://x.example/cb#frag")).toBe(false);
    expect(okRedirectUri("javascript:alert(1)")).toBe(false);
    expect(okRedirectUri("com.example.app:/cb")).toBe(true);
  });
  it("resource must be this MCP server", () => {
    expect(okResource(undefined, O)).toBe(true);
    expect(okResource(`${O}/api/mcp`, O)).toBe(true);
    expect(okResource(`${O}/api/mcp/`, O)).toBe(true);
    expect(okResource("https://other.example/mcp", O)).toBe(false);
  });
  it("metadata and 401 header point at each other", () => {
    expect(serverMetadata(O).code_challenge_methods_supported).toEqual(["S256"]);
    expect(wwwAuthenticate(O)).toContain(`${O}/.well-known/oauth-protected-resource/api/mcp`);
  });
  it("back-to keeps the app's own query", () => {
    expect(backTo("https://a.example/cb?x=1", { code: "c", state: "s" })).toBe("https://a.example/cb?x=1&code=c&state=s");
  });
});

describe("authorize request", () => {
  const client = { redirectUris: ["https://claude.ai/api/mcp/auth_callback"] };
  const good = { client_id: "ftc_x", redirect_uri: client.redirectUris[0], response_type: "code", code_challenge: challenge, code_challenge_method: "S256", state: "st" };
  it("accepts a proper request", () => expect("ok" in readAuthorize(good, client, O)).toBe(true));
  it("shows unknown apps and unregistered return addresses on the page, never redirecting", () => {
    expect("show" in readAuthorize(good, null, O)).toBe(true);
    expect("show" in readAuthorize({ ...good, redirect_uri: "https://evil.example/cb" }, client, O)).toBe(true);
  });
  it("sends other problems back to the app", () => {
    const r = readAuthorize({ ...good, code_challenge_method: "plain" }, client, O);
    expect("send" in r && r.send).toContain("error=invalid_request");
    expect("send" in readAuthorize({ ...good, code_challenge: undefined }, client, O)).toBe(true);
    expect("send" in readAuthorize({ ...good, resource: "https://other.example" }, client, O)).toBe(true);
  });
});
