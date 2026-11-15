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
    expect(planAction(SECURITY_PLANS[0], "bn").href).toBe(`/pay?item=security-${SECURITY_PLANS[0].id}&lang=bn`);
  });

  it("reads the admin list case-insensitively", () => {
    process.env.ADMIN_EMAILS = " Owner@Example.com, second@example.com ,";
    expect(adminEmails()).toEqual(["owner@example.com", "second@example.com"]);
  });
});
