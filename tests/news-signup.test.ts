import { beforeEach, describe, expect, it, vi } from "vitest";

// The news email signup's Server Action, with the database and the email service replaced.
// Each test gets its own IP so the rate limit doesn't leak between tests.
let ip = 0;
const dbConfigured = vi.fn(() => true);
const canSend = vi.fn(() => true);
const sendEmail = vi.fn<(...args: unknown[]) => Promise<boolean>>(async () => true);
const requestNewsSubscription = vi.fn<(...args: unknown[]) => Promise<unknown>>(async () => ({
  kind: "confirm",
  confirmToken: "c".repeat(48),
  unsubscribeToken: "u".repeat(48),
}));

vi.mock("next/headers", () => ({ headers: async () => new Map([["x-forwarded-for", `10.1.0.${ip}`]]) }));
vi.mock("@/lib/mongodb", () => ({ isDatabaseConfigured: () => dbConfigured() }));
vi.mock("@/lib/news-subscribers", () => ({ requestNewsSubscription: (...a: unknown[]) => requestNewsSubscription(...a) }));
vi.mock("@/lib/email", async () => ({
  escapeHtml: (await vi.importActual<typeof import("@/lib/email")>("@/lib/email")).escapeHtml,
  canSendEmail: () => canSend(),
  sendEmail: (...a: unknown[]) => sendEmail(...a),
}));

const { subscribeNewsAction } = await import("@/lib/news-actions");

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [k, v] of Object.entries({ email: "Reader@Example.com", lang: "en", company: "", ...fields })) data.set(k, v);
  return data;
}
const subscribe = (fields: Record<string, string> = {}) => subscribeNewsAction({ status: "idle" }, form(fields));

beforeEach(() => {
  ip += 1;
  vi.clearAllMocks();
  dbConfigured.mockReturnValue(true);
  canSend.mockReturnValue(true);
  sendEmail.mockResolvedValue(true);
});

describe("subscribeNewsAction", () => {
  it("stores a lower-cased address and emails a confirmation link", async () => {
    expect(await subscribe()).toEqual({ status: "sent", emailed: true });
    expect(requestNewsSubscription).toHaveBeenCalledWith("reader@example.com", "en");
    const mail = sendEmail.mock.calls[0][0] as { to: string; text: string; headers: Record<string, string> };
    expect(mail.to).toBe("reader@example.com");
    expect(mail.text).toContain(`/api/news/confirm?token=${"c".repeat(48)}`);
    expect(mail.headers["List-Unsubscribe"]).toContain(`/api/news/unsubscribe?token=${"u".repeat(48)}`);
  });

  it("writes the confirmation email in Bangla for Bangla visitors", async () => {
    await subscribe({ lang: "bn" });
    expect(requestNewsSubscription).toHaveBeenCalledWith("reader@example.com", "bn");
    expect((sendEmail.mock.calls[0][0] as { subject: string }).subject).toContain("নিউজ");
  });

  it("rejects a bad address without touching the database", async () => {
    expect((await subscribe({ email: "not-an-email" })).status).toBe("error");
    expect(requestNewsSubscription).not.toHaveBeenCalled();
  });

  it("ignores bots that fill the hidden field", async () => {
    expect(await subscribe({ company: "Acme" })).toEqual({ status: "sent", emailed: true });
    expect(requestNewsSubscription).not.toHaveBeenCalled();
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it("gives the same answer and sends nothing for an already confirmed address", async () => {
    requestNewsSubscription.mockResolvedValueOnce({ kind: "already" });
    expect(await subscribe()).toEqual({ status: "sent", emailed: true });
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it("falls back to a prefilled email when there is no database", async () => {
    dbConfigured.mockReturnValue(false);
    expect(await subscribe()).toEqual({ status: "fallback", email: "reader@example.com" });
  });

  it("saves the address but says so when no email service is connected yet", async () => {
    canSend.mockReturnValue(false);
    expect(await subscribe()).toEqual({ status: "sent", emailed: false });
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it("shows an error when the confirmation email cannot be sent", async () => {
    sendEmail.mockResolvedValue(false);
    expect((await subscribe()).status).toBe("error");
  });

  it("shows an error when the database fails", async () => {
    requestNewsSubscription.mockRejectedValueOnce(new Error("down"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await subscribe()).status).toBe("error");
  });

  it("limits repeated tries from one address", async () => {
    for (let i = 0; i < 5; i++) await subscribe();
    expect((await subscribe()).status).toBe("error");
  });
});
