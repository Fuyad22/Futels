import { describe, expect, it } from "vitest";
import { BN_PAGES, formatDate, hasBangla, href, plainPath, switchHref } from "@/lib/i18n-paths";
import { translator } from "@/lib/i18n";

describe("links between English and Bangla", () => {
  it("knows which pages exist in both languages", () => {
    for (const page of BN_PAGES) expect(hasBangla(page)).toBe(true);
    expect(hasBangla("/news/any-post")).toBe(true);
    expect(hasBangla("/dashboard")).toBe(false);
    expect(hasBangla("/login")).toBe(false);
  });

  it("turns Bangla (plain) links into English ones under /en", () => {
    expect(href("en", "/")).toBe("/en");
    expect(href("en", "/founder")).toBe("/en/founder");
    expect(href("en", "/news/some-post")).toBe("/en/news/some-post");
    expect(href("en", "/#faq")).toBe("/en#faq");
    expect(href("en", "/contact?topic=web")).toBe("/en/contact?topic=web");
  });

  it("leaves pages without English, other apps and outside links alone", () => {
    expect(href("en", "/dashboard")).toBe("/dashboard");
    expect(href("en", "/futels-education")).toBe("/futels-education");
    expect(href("en", "https://example.com")).toBe("https://example.com");
    expect(href("en", "//cdn.example.com/x.js")).toBe("//cdn.example.com/x.js");
    expect(href("en", "mailto:support@futels.tech")).toBe("mailto:support@futels.tech");
    expect(href("bn", "/founder")).toBe("/founder");
  });

  it("finds the plain page behind an English one", () => {
    expect(plainPath("/en")).toBe("/");
    expect(plainPath("/en/work")).toBe("/work");
    expect(plainPath("/work")).toBe("/work");
    expect(plainPath("/ens")).toBe("/ens");
  });

  it("points the language switch at the same page in the other language", () => {
    expect(switchHref("/work", "en")).toBe("/en/work");
    expect(switchHref("/en/work", "bn")).toBe("/work");
    expect(switchHref("/en", "bn")).toBe("/");
    expect(switchHref("/dashboard", "en")).toBe("/dashboard"); // no English version: stay
  });

  it("writes dates in each language", () => {
    expect(formatDate("2026-10-21", "en")).toBe("21 October 2026");
    expect(formatDate("2026-10-21", "bn")).toMatch(/অক্টোবর/);
  });

  it("translates to Bangla and falls back to English", () => {
    const bn = translator("bn");
    expect(bn("Contact us")).not.toBe("Contact us");
    expect(bn("A sentence nobody translated")).toBe("A sentence nobody translated");
    expect(translator("en")("Contact us")).toBe("Contact us");
  });
});
