import { describe, expect, it, vi } from "vitest";

vi.mock("@clerk/nextjs/server", () => ({ auth: vi.fn(), clerkClient: vi.fn(), currentUser: vi.fn() }));

const { safeNext } = await import("@/lib/auth/session");
const { destinationOf } = await import("@/lib/auth/destination");

// Where to go after login comes from the address bar, so a link must never be able to send people to another site.
const TAB = String.fromCharCode(9);
const NEWLINE = String.fromCharCode(10);
const RETURN = String.fromCharCode(13);

describe("page to open after login", () => {
  it("keeps pages on this site", () => {
    for (const path of ["/dashboard", "/new", "/approvals/abc?tab=2", "/downloads/futels-shield.apk", "/oauth/authorize?client_id=x&state=a%2Fb", "/new#top"]) {
      expect(safeNext(path)).toBe(path);
    }
  });

  it("refuses every way of writing another site", () => {
    const bad = [
      "//evil.example",
      "/\\evil.example",
      `/${TAB}/evil.example`,
      `/${NEWLINE}/evil.example`,
      `/${RETURN}${NEWLINE}/evil.example`,
      `/${TAB}\\evil.example`,
      "/.//evil.example",
      "/x/..//evil.example",
      "https://evil.example",
      "javascript:alert(1)",
      "",
      undefined,
      ["/new"],
    ];
    for (const next of bad) expect(safeNext(next), JSON.stringify(next)).toBe("/dashboard");
  });

  it("covers both address forms the login page accepts", () => {
    expect(destinationOf({ next: `/${TAB}/evil.example` })).toBe("/dashboard");
    expect(destinationOf({ redirect_url: "https://www.futels.com//evil.example" })).toBe("/dashboard");
    expect(destinationOf({ redirect_url: "https://evil.example/new" })).toBe("/dashboard");
    expect(destinationOf({ redirect_url: "https://www.futels.com/new?a=1" })).toBe("/new?a=1");
  });
});
