import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { turnstileEnabled, verifyTurnstile } from "@/lib/turnstile";

const form = (token?: string) => {
  const data = new FormData();
  if (token !== undefined) data.set("cf-turnstile-response", token);
  return data;
};

const switchOn = () => {
  vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "site");
  vi.stubEnv("TURNSTILE_SECRET_KEY", "secret");
};

describe("verifyTurnstile", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("is off unless both keys are set", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");
    expect(turnstileEnabled()).toBe(false);
    expect(await verifyTurnstile(form())).toBe(true);
    // A secret without a site key must not lock everyone out (no widget would ever send a token).
    vi.stubEnv("TURNSTILE_SECRET_KEY", "secret");
    expect(turnstileEnabled()).toBe(false);
    expect(await verifyTurnstile(form())).toBe(true);
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "site");
    expect(await verifyTurnstile(form())).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects a missing or oversized token without calling Cloudflare", async () => {
    switchOn();
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(await verifyTurnstile(form())).toBe(false);
    expect(await verifyTurnstile(form(""))).toBe(false);
    expect(await verifyTurnstile(form("x".repeat(3000)))).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns Cloudflare's answer and sends the secret, token and visitor's IP", async () => {
    switchOn();
    const fetchMock = vi.fn(async () => Response.json({ success: true }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await verifyTurnstile(form("token"), "203.0.113.5")).toBe(true);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, { body: URLSearchParams }];
    expect(url).toBe("https://challenges.cloudflare.com/turnstile/v0/siteverify");
    expect(init.body.get("secret")).toBe("secret");
    expect(init.body.get("response")).toBe("token");
    expect(init.body.get("remoteip")).toBe("203.0.113.5");

    fetchMock.mockImplementation(async () => Response.json({ success: false, "error-codes": ["invalid-input-response"] }));
    expect(await verifyTurnstile(form("token"))).toBe(false);
    fetchMock.mockImplementation(async () => Response.json({ success: false, "error-codes": ["timeout-or-duplicate"] }));
    expect(await verifyTurnstile(form("token"))).toBe(false);
  });

  it("leaves out an unknown IP", async () => {
    switchOn();
    const fetchMock = vi.fn(async () => Response.json({ success: true }));
    vi.stubGlobal("fetch", fetchMock);
    await verifyTurnstile(form("token"), "unknown");
    const init = (fetchMock.mock.calls[0] as unknown as [string, { body: URLSearchParams }])[1];
    expect(init.body.has("remoteip")).toBe(false);
  });

  it("lets the form through when Cloudflare is down or answers with an error page", async () => {
    switchOn();
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); }));
    expect(await verifyTurnstile(form("token"))).toBe(true);
    vi.stubGlobal("fetch", vi.fn(async () => new Response("bad gateway", { status: 502 })));
    expect(await verifyTurnstile(form("token"))).toBe(true);
  });

  it("lets the form through when our own secret key is wrong (Cloudflare answers 400)", async () => {
    switchOn();
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ success: false, "error-codes": ["invalid-input-secret"] }, { status: 400 })));
    expect(await verifyTurnstile(form("token"))).toBe(true);
  });

  it("refuses a junk token even when Cloudflare answers it with an error status", async () => {
    switchOn();
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ success: false, "error-codes": ["invalid-input-response"] }, { status: 400 })));
    expect(await verifyTurnstile(form("junk"))).toBe(false);
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ success: false, "error-codes": ["invalid-input-secret", "invalid-input-response"] }, { status: 400 })));
    expect(await verifyTurnstile(form("junk"))).toBe(false);
  });

  it("refuses a failed answer that gives no reason", async () => {
    switchOn();
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ success: false })));
    expect(await verifyTurnstile(form("token"))).toBe(false);
  });

  it("uses TURNSTILE_VERIFY_URL when set", async () => {
    switchOn();
    vi.stubEnv("TURNSTILE_VERIFY_URL", "http://127.0.0.1:9/verify");
    const fetchMock = vi.fn(async () => Response.json({ success: true }));
    vi.stubGlobal("fetch", fetchMock);
    await verifyTurnstile(form("token"));
    expect((fetchMock.mock.calls[0] as unknown as [string])[0]).toBe("http://127.0.0.1:9/verify");
  });
});
