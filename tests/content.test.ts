import { existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BN_PAGES } from "@/lib/i18n-paths";
import { NEWS, getNewsPost } from "@/lib/news";
import { PRODUCT_LINES, STATUS_LABEL } from "@/lib/products";
import { WORK } from "@/lib/work";
import { CONTACT_TOPICS, isContactTopic } from "@/lib/contact-topics";

const page = (path: string) => join("src", "app", ...path.split("/").filter(Boolean), "page.tsx");

describe("pages", () => {
  it("has a Bangla (plain address) and an English (/en) page for every page listed as bilingual", () => {
    for (const path of BN_PAGES) {
      expect(existsSync(page(path)), page(path)).toBe(true);
      expect(existsSync(page(`/en${path === "/" ? "" : path}`)), `en ${path}`).toBe(true);
    }
    expect(existsSync(page("/news/[slug]"))).toBe(true);
    expect(existsSync(page("/en/news/[slug]"))).toBe(true);
  });
});

describe("news", () => {
  it("has unique slugs, real dates and the newest first", () => {
    const slugs = NEWS.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const post of NEWS) {
      expect(post.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(post.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(Number.isNaN(Date.parse(post.date))).toBe(false);
      expect(post.body.length).toBeGreaterThan(0);
      expect(getNewsPost(post.slug)).toBe(post);
    }
    const dates = NEWS.map((p) => p.date);
    expect([...dates].sort().reverse()).toEqual(dates);
    expect(getNewsPost("no-such-post")).toBeUndefined();
  });
});

describe("products and work", () => {
  it("lists each product once with a known status and a working link", () => {
    const keys = PRODUCT_LINES.map((p) => p.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const p of PRODUCT_LINES) {
      expect(STATUS_LABEL[p.status]).toBeTruthy();
      expect(p.href).toMatch(/^(\/|https:\/\/)/);
    }
  });

  it("links every past project to a real address", () => {
    for (const project of WORK) for (const link of project.links) expect(link.href).toMatch(/^https:\/\//);
  });

  it("knows the contact topics", () => {
    for (const topic of Object.keys(CONTACT_TOPICS)) expect(isContactTopic(topic)).toBe(true);
    expect(isContactTopic("toString")).toBe(false); // not fooled by built-in names
    expect(isContactTopic(undefined)).toBe(false);
  });
});

describe("Bangla", () => {
  // Words that stay in English on the Bangla pages on purpose: names of technologies, the
  // Approvals product (hidden for now), and a code word the scan picks up.
  const KEEP_ENGLISH = new Set([
    "Flutter", "Dart", "Supabase", "Gemini", "Python", "spaCy", "Flask", "Docker", "NLP", "HTML", "CSS", "JavaScript",
    "Get client work approved and paid from one link.",
    "Send your work to a client as one link. They leave notes, approve it and pay the deposit, with no back-and-forth emails.",
    "Client approvals isn't available yet.",
    "lang",
  ]);

  it("has Bangla for every sentence on the Bangla pages", () => {
    const out = execFileSync(process.execPath, ["scripts/bangla-missing.mjs", ".", "--missing"], { encoding: "utf8" });
    const missing = out.split("\n").slice(1).filter(Boolean).map((line) => JSON.parse(line) as string);
    expect(missing.filter((k) => !KEEP_ENGLISH.has(k))).toEqual([]);
  });
});
