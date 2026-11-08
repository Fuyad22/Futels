import { describe, expect, it } from "vitest";
import { BN_PAGES, englishPath, formatDate, hasBangla, href, switchHref } from "@/lib/i18n-paths";
import { translator } from "@/lib/i18n";

describe("links between English and Bangla", () => {
  it("knows which pages have a Bangla version", () => {
    for (const page of BN_PAGES) expect(hasBangla(page)).toBe(true);
    expect(hasBangla("/news/any-post")).toBe(true);
    expect(hasBangla("/dashboard")).toBe(false);
    expect(hasBangla("/login")).toBe(false);
  });

  it("turns English links into Bangla ones", () => {
    expect(href("bn", "/")).toBe("/bn");
    expect(href("bn", "/founder")).toBe("/bn/founder");
    expect(href("bn", "/news/some-post")).toBe("/bn/news/some-post");
    expect(href("bn", "/#faq")).toBe("/bn#faq");
    expect(href("bn", "/contact?topic=web")).toBe("/bn/contact?topic=web");
  });

  it("leaves pages without Bangla, other apps and outside links alone", () => {
    expect(href("bn", "/dashboard")).toBe("/dashboard");
    expect(href("bn", "/futels-education")).toBe("/futels-education");
    expect(href("bn", "https://example.com")).toBe("https://example.com");
    expect(href("bn", "//cdn.example.com/x.js")).toBe("//cdn.example.com/x.js");
    expect(href("bn", "mailto:support@futels.tech")).toBe("mailto:support@futels.tech");
    expect(href("en", "/founder")).toBe("/founder");
  });

  it("finds the English page behind a Bangla one", () => {
    expect(englishPath("/bn")).toBe("/");
    expect(englishPath("/bn/work")).toBe("/work");
    expect(englishPath("/work")).toBe("/work");
    expect(englishPath("/bnx")).toBe("/bnx");
  });

  it("points the language switch at the same page in the other language", () => {
    expect(switchHref("/work", "bn")).toBe("/bn/work");
    expect(switchHref("/bn/work", "en")).toBe("/work");
    expect(switchHref("/bn", "en")).toBe("/");
    expect(switchHref("/dashboard", "bn")).toBe("/dashboard"); // no Bangla version: stay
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
