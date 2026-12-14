import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { getAction, isFree, PAYMENTS_LIVE, priceLabel, STORE_APPS, taka, type StoreApp } from "@/lib/store";

describe("Futels Store listings", () => {
  it("lists each app once, with text in both languages", () => {
    const slugs = STORE_APPS.map((a) => a.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const app of STORE_APPS) {
      expect(app.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(app.platforms.length).toBeGreaterThan(0);
      expect(app.points.length).toBeGreaterThanOrEqual(2);
      for (const text of [app.tagline, app.facts, app.get.label, ...app.points, ...(app.more ? [app.more.label] : [])]) {
        expect(text.en.trim(), app.slug).not.toBe("");
        expect(text.bn.trim(), app.slug).not.toBe("");
      }
    }
  });

  it("has a real price: zero for free apps, a whole number of Taka otherwise", () => {
    for (const app of STORE_APPS) {
      expect(Number.isInteger(app.priceBdt)).toBe(true);
      expect(app.priceBdt).toBeGreaterThanOrEqual(0);
    }
  });

  it("links to files and pages that exist", () => {
    for (const app of STORE_APPS) {
      for (const link of [app.get, ...(app.more ? [app.more] : [])]) {
        expect(link.href).toMatch(/^(\/|https:\/\/)/);
        if (link.href.startsWith("/downloads/")) expect(existsSync(join("apk", link.href.replace("/downloads/", ""))), link.href).toBe(true);
      }
      if (app.get.download) expect(app.get.href).toMatch(/\.apk$/);
    }
  });

  it("never gives a paid app a Buy button before payments are live", () => {
    const paid: StoreApp = { ...STORE_APPS[0], slug: "paid-example", priceBdt: 499, get: { label: { en: "Buy", bn: "কিনুন" }, href: "/checkout/x" } };
    expect(isFree(paid)).toBe(false);
    expect(PAYMENTS_LIVE).toBe(false); // flip it, and update this test, only when SSLCOMMERZ checkout works
    expect(getAction(paid).href).toBe("/contact?topic=product");
    expect(getAction(paid).label.en).toBe("Subscribe"); // paid apps are subscriptions: a request, not a purchase
    expect(getAction(STORE_APPS[0])).toBe(STORE_APPS[0].get);
  });

  it("opens a paid app that starts with a free trial, and shows Futels Education's price", () => {
    const education = STORE_APPS.find((a) => a.slug === "futels-education")!;
    expect(education.trial).toBeDefined();
    expect(getAction(education)).toBe(education.get);
    expect(priceLabel(education, false)).toEqual({ main: "৳1,000 / month", yearly: "or ৳10,000 / year" });
  });

  it("shows a paid app's price per month, and per year when there is one", () => {
    const monthly: StoreApp = { ...STORE_APPS[0], priceBdt: 499 };
    expect(priceLabel(monthly, false)).toEqual({ main: "৳499 / month", yearly: undefined });
    expect(priceLabel({ ...monthly, yearlyBdt: 4990 }, false)).toEqual({ main: "৳499 / month", yearly: "or ৳4,990 / year" });
    expect(priceLabel({ ...monthly, yearlyBdt: 4990 }, true)).toEqual({ main: "৳৪৯৯ / মাস", yearly: "অথবা ৳৪,৯৯০ / বছর" });
  });

  it("shows prices in Taka, with Bangla digits on the Bangla page", () => {
    expect(taka(499, false)).toBe("৳499");
    expect(taka(1500, false)).toMatch(/^৳1,500$/);
    expect(taka(499, true)).toBe("৳৪৯৯");
  });
});
