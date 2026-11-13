import { beforeEach, describe, expect, it, vi } from "vitest";

// The contact form's Server Action, with everything outside it replaced: no database, no
// email and no Formspree are touched. Each test gets its own IP so the rate limit doesn't leak.
let ip = 0;
const sendNotificationEmail = vi.fn<(...args: unknown[]) => Promise<boolean>>(async () => true);
const saveInquiry = vi.fn<(...args: unknown[]) => Promise<void>>(async () => {});
const dbConfigured = vi.fn(() => true);

vi.mock("next/headers", () => ({ headers: async () => new Map([["x-forwarded-for", `10.0.0.${ip}`]]) }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/stripe", () => ({ getStripe: vi.fn(), isStripeConfigured: () => false }));
vi.mock("@/lib/notify", () => ({ notifyOwner: vi.fn() }));
vi.mock("@/lib/auth/session", () => ({ requireUser: vi.fn() }));
vi.mock("@/lib/waitlist", () => ({ addToWaitlist: vi.fn() }));
vi.mock("@/lib/data", () => ({}));
vi.mock("@/lib/mongodb", () => ({ isDatabaseConfigured: () => dbConfigured() }));
vi.mock("@/lib/inquiries", () => ({ saveInquiry: (...a: unknown[]) => saveInquiry(...a) }));
vi.mock("@/lib/email", async () => ({
  escapeHtml: (await vi.importActual<typeof import("@/lib/email")>("@/lib/email")).escapeHtml,
  sendNotificationEmail: (...a: unknown[]) => sendNotificationEmail(...a),
}));

const fetchMock = vi.fn<(...args: unknown[]) => Promise<Response>>(async () => new Response('{"ok":true}', { status: 200 }));
vi.stubGlobal("fetch", fetchMock);

const { sendContactAction } = await import("@/lib/actions");

function form(fields: Record<string, string>) {
  const data = new FormData();
  const base = {
    name: "Rahim Uddin",
    email: "Rahim@Example.com",
    topic: "project",
    organization: "",
    message: "We need a website for our shop in Sylhet.",
    lang: "en",
  };
  for (const [k, v] of Object.entries({ ...base, ...fields })) data.set(k, v);
  return data;
}
const send = (fields: Record<string, string> = {}) => sendContactAction({ status: "idle" }, form(fields));

beforeEach(() => {
  ip += 1;
  vi.clearAllMocks();
  vi.restoreAllMocks();
  dbConfigured.mockReturnValue(true);
  sendNotificationEmail.mockResolvedValue(true);
  saveInquiry.mockResolvedValue(undefined);
  fetchMock.mockImplementation(async () => new Response('{"ok":true}', { status: 200 }));
});

describe("contact form", () => {
  it("saves a good message, emails it and copies it to Formspree", async () => {
    expect(await send()).toEqual({ status: "sent" });
    expect(saveInquiry).toHaveBeenCalledWith(expect.objectContaining({ name: "Rahim Uddin", email: "rahim@example.com", topic: "project" }));
    expect(sendNotificationEmail).toHaveBeenCalledOnce();
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain("formspree.io/f/");
    expect(JSON.parse(String(init.body))).toMatchObject({ email: "rahim@example.com", about: "Custom software for my business" });
  });

  it("leaves the Formspree copy to the browser when the page says it sends it", async () => {
    expect(await send({ formspree: "browser" })).toEqual({ status: "sent" });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(saveInquiry).toHaveBeenCalledOnce();
  });

  it("escapes HTML in the email so nobody can inject markup", async () => {
    await send({ message: "<script>alert(1)</script> please call me back" });
    const [, html] = sendNotificationEmail.mock.calls[0] as unknown as [string, string];
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });

  it.each([
    [{ name: "" }, "Please tell us your name."],
    [{ email: "not-an-email" }, "That email doesn't look right. Mind checking it?"],
    [{ topic: "pizza" }, "Please pick what your message is about."],
    [{ message: "hi" }, "Please write a little more so we can help."],
    [{ message: "x".repeat(5001) }, "Please keep your message under 5,000 characters."],
  ])("refuses %o and keeps what was typed", async (fields, message) => {
    const result = await send(fields);
    expect(result).toMatchObject({ status: "error", message });
    if (result.status === "error") expect(result.values.name).toBe((fields as { name?: string }).name ?? "Rahim Uddin");
    expect(saveInquiry).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("answers in Bangla on the Bangla page", async () => {
    const result = await send({ lang: "bn", name: "" });
    expect(result.status).toBe("error");
    if (result.status === "error") expect(result.message).toMatch(/[ঀ-৿]/);
  });

  it("quietly drops bots that fill the hidden field", async () => {
    expect(await send({ website: "http://spam.example" })).toEqual({ status: "sent" });
    expect(saveInquiry).not.toHaveBeenCalled();
    expect(sendNotificationEmail).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("stops a sixth message in a minute from the same person", async () => {
    for (let i = 0; i < 5; i++) expect((await send()).status).toBe("sent");
    expect(await send()).toMatchObject({ status: "error", message: "Too many messages. Please wait a minute and try again." });
  });

  it("still counts as sent when only one way works", async () => {
    dbConfigured.mockReturnValue(false);
    sendNotificationEmail.mockResolvedValue(false);
    expect(await send()).toEqual({ status: "sent" }); // Formspree took it
  });

  it("hands the visitor a ready email when nothing could take the message", async () => {
    dbConfigured.mockReturnValue(false);
    sendNotificationEmail.mockResolvedValue(false);
    fetchMock.mockImplementation(async () => new Response("nope", { status: 500 }));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const result = await send();
    expect(result).toMatchObject({ status: "fallback" });
    if (result.status === "fallback") expect(result.body).toContain("rahim@example.com");
  });

  it("keeps going when the database fails", async () => {
    saveInquiry.mockRejectedValue(new Error("db down"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await send()).toEqual({ status: "sent" });
  });

  it("keeps going when Formspree can't be reached", async () => {
    fetchMock.mockImplementation(async () => {
      throw new Error("network down");
    });
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await send()).toEqual({ status: "sent" });
  });
});
