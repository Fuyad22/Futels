import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DOC_GROUPS, DOC_GUIDES, type DocSection } from "@/lib/docs";
import { BN_PAGES, href } from "@/lib/i18n-paths";

const texts = (sections: DocSection[]) =>
  sections.flatMap((s) => [s.title, ...(s.text ?? []), ...(s.after ?? []), ...(s.steps ?? []), ...(s.list ?? []), ...(s.faq ?? []).flat()]);

// Pages of this site that a guide may link to, besides those with a Bangla version.
const OTHER_PAGES = ["/signup", "/login", "/futels-education", "/futels-ai", "/futels-agriculture/app"];
const guidePaths = DOC_GUIDES.map((guide) => `/docs/${guide.slug}`);

describe("help guides", () => {
  it("have unique slugs, a known group and an icon that exists", () => {
    expect(new Set(DOC_GUIDES.map((g) => g.slug)).size).toBe(DOC_GUIDES.length);
    for (const guide of DOC_GUIDES) {
      expect(DOC_GROUPS.map((g) => g.id)).toContain(guide.group);
      const icon = guide.icon === "futels" ? "src/app/icon.svg" : `public/icons/products/${guide.icon}.svg`;
      expect(existsSync(icon), icon).toBe(true);
      expect(guide.updated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("are written in both languages, with unique section titles", () => {
    for (const guide of DOC_GUIDES) {
      for (const lang of ["en", "bn"] as const) {
        expect(guide[lang].length, `${guide.slug} ${lang}`).toBeGreaterThan(1);
        const titles = guide[lang].map((s) => s.title);
        expect(new Set(titles).size, `${guide.slug} ${lang}`).toBe(titles.length);
      }
      expect(guide.summary.bn).toMatch(/[ঀ-৿]/);
      expect(texts(guide.bn).join(" ")).toMatch(/[ঀ-৿]/);
    }
  });

  it("only link to pages that exist", () => {
    for (const guide of DOC_GUIDES) {
      for (const text of [...texts(guide.en), ...texts(guide.bn)]) {
        for (const [, to] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
          if (/^https?:/.test(to)) continue;
          const path = to.split("#")[0];
          expect([...BN_PAGES, ...OTHER_PAGES, ...guidePaths], `${guide.slug}: ${to}`).toContain(path);
        }
      }
    }
  });

  it("have Bangla and English addresses", () => {
    expect(href("en", "/docs")).toBe("/en/docs");
    expect(href("en", "/docs/futels-shield")).toBe("/en/docs/futels-shield");
    expect(href("bn", "/docs/futels-shield")).toBe("/docs/futels-shield");
  });
});
