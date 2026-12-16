import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { pageText, safeUrl } from "@/lib/library/sources";

describe("Futels Library", () => {
  // A real Wikisource answer: the front page of শ্রীকান্ত (প্রথম পর্ব).
  const page = JSON.parse(readFileSync(new URL("./fixtures/wikisource-srikanta.json", import.meta.url), "utf8")).parse;

  it("turns a Wikisource page into plain text and its chapters in book order", () => {
    const { blocks, chapters } = pageText(page.text, page.title);
    expect(chapters[0]).toBe("শ্রীকান্ত (প্রথম পর্ব)/প্রথম পরিচ্ছেদ");
    expect(chapters[1]).toBe("শ্রীকান্ত (প্রথম পর্ব)/দ্বিতীয় পরিচ্ছেদ");
    expect(chapters).toHaveLength(12);
    const all = blocks.join("\n");
    expect(all).not.toMatch(/[<>]|mw-parser-output|\{/);
    expect(blocks.length).toBeGreaterThan(0);
  });

  it("keeps the HTML out and line breaks in", () => {
    const { blocks } = pageText('<p>এক<br>দুই &amp; <b>তিন</b><span class="pagenum ws-pagenum">[২]</span></p><div class="ws-noexport"><div>x</div>y</div><p>শেষ<sup>১</sup></p><script>alert(1)</script>', "T");
    expect(blocks).toEqual(["এক\nদুই & তিন", "শেষ"]);
  });

  it("only passes on web links", () => {
    expect(safeUrl("javascript:alert(1)")).toBeNull();
    expect(safeUrl("https://example.org/a.pdf")).toBe("https://example.org/a.pdf");
    expect(safeUrl(null)).toBeNull();
  });
});
