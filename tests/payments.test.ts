import { afterEach, describe, expect, it } from "vitest";
import { findPayItem, normaliseMobile, normaliseTrxId, payItems, priceFor } from "@/lib/payments";
import { adminEmails, bkashNumber, manualPaymentsOn } from "@/lib/payments-config";
import { planAction, SECURITY_PLANS } from "@/lib/security-plans";

// Manual bKash payments: what customers type in is checked here, and prices only ever come from the server.
describe("manual bKash payments", () => {
  const saved = { ...process.env };
  afterEach(() => {
    process.env = { ...saved };
  });

  it("accepts real-looking TrxIDs and nothing else", () => {
    expect(normaliseTrxId(" 9a1b2c3d4e ")).toBe("9A1B2C3D4E");
    expect(normaliseTrxId("9A1B 2C3D 4E")).toBe("9A1B2C3D4E");
    expect(normaliseTrxId("short")).toBeNull();
    expect(normaliseTrxId("9A1B2C3D4E<script>")).toBeNull();
    expect(normaliseTrxId(null)).toBeNull();
  });

  it("accepts Bangladeshi mobile numbers in the usual ways", () => {
    expect(normaliseMobile("01712345678")).toBe("01712345678");
    expect(normaliseMobile("+880 1712-345678")).toBe("01712345678");
    expect(normaliseMobile("8801712345678")).toBe("01712345678");
    expect(normaliseMobile("01212345678")).toBeNull();
    expect(normaliseMobile("0171234567")).toBeNull();
  });

  it("prices come from the plans, never from the form", () => {
    const watch = findPayItem("security-watch");
    expect(watch).toBeDefined();
    expect(priceFor(watch!, "month")).toBe(SECURITY_PLANS.find((p) => p.id === "watch")!.priceBdt);
    expect(priceFor(watch!, "year")).toBeUndefined();
    expect(findPayItem("security-free-forever")).toBeUndefined();
    expect(findPayItem({})).toBeUndefined();
    expect(new Set(payItems().map((i) => i.id)).size).toBe(payItems().length);
  });

  it("is off until BKASH_NUMBER is set, then Subscribe opens /pay", () => {
    delete process.env.BKASH_NUMBER;
    expect(manualPaymentsOn()).toBe(false);
    expect(planAction(SECURITY_PLANS[0]).href).toMatch(/^\/contact/);
    process.env.BKASH_NUMBER = "017-1234 5678";
    expect(bkashNumber()).toBe("01712345678");
    expect(manualPaymentsOn()).toBe(true);
    expect(planAction(SECURITY_PLANS[0]).href.startsWith(`/pay?item=security-${SECURITY_PLANS[0].id}`)).toBe(true);
  });

  it("reads the admin list case-insensitively", () => {
    process.env.ADMIN_EMAILS = " Owner@Example.com, second@example.com ,";
    expect(adminEmails()).toEqual(["owner@example.com", "second@example.com"]);
  });
});

describe("reading bKash SMS", async () => {
  const { isFromBkash, parseBkashSms, smsMatches } = await import("@/lib/bkash-sms");

  it("reads Send Money, merchant payment and cash-in messages", () => {
    expect(parseBkashSms("You have received Tk 500.00 from 01712345678. Fee Tk 0.00. Balance Tk 1,500.00. TrxID 9A1B2C3D4E at 16/11/2026 10:30")).toEqual({
      trxId: "9A1B2C3D4E", amountBdt: 500, from: "01712345678", kind: "send-money",
    });
    expect(parseBkashSms("You have received payment Tk 1,500.00 from 01812345678. Ref Futels. Fee Tk 0.00. Balance Tk 9,000.00. TrxID BHK7ABCD12 at 16/11/2026 10:30")).toMatchObject({
      amountBdt: 1500, from: "01812345678", kind: "payment", trxId: "BHK7ABCD12",
    });
    expect(parseBkashSms("Cash In Tk 500.00 from 01912345678 successful. Fee Tk 0.00. Balance Tk 1,500.00. TrxID 9A1B2C3D4F at 16/11/2026")).toMatchObject({ kind: "cash-in" });
  });

  it("ignores money going out, OTPs and offers", () => {
    expect(parseBkashSms("Send Money Tk 500.00 to 01712345678 successful. Fee Tk 0.00. Balance Tk 1,000.00. TrxID 9A1B2C3D4E")).toBeNull();
    expect(parseBkashSms("Your bKash verification code is 123456")).toBeNull();
    expect(parseBkashSms("Get 10% cashback on bKash payments!")).toBeNull();
  });

  it("only trusts the bKash sender", () => {
    expect(isFromBkash("bKash")).toBe(true);
    expect(isFromBkash("01712345678")).toBe(false);
    expect(isFromBkash(undefined)).toBe(false);
  });

  it("matches only the same TrxID, enough money and the same sender", () => {
    const sms = { trxId: "9A1B2C3D4E", amountBdt: 500, from: "01712345678", kind: "send-money" as const };
    expect(smsMatches(sms, { trxId: "9A1B2C3D4E", amountBdt: 500, senderNumber: "01712345678" })).toBe(true);
    expect(smsMatches(sms, { trxId: "9A1B2C3D4E", amountBdt: 1500, senderNumber: "01712345678" })).toBe(false);
    expect(smsMatches(sms, { trxId: "9A1B2C3D4E", amountBdt: 500, senderNumber: "01812345678" })).toBe(false);
    expect(smsMatches(sms, { trxId: "XXXXXXXXXX", amountBdt: 500, senderNumber: "01712345678" })).toBe(false);
  });
});
