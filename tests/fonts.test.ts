import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BANGLA_FONTS, HEADING_FONT, TEXT_FONT, WORD_FONT } from "@/lib/fonts";

// The font files, their rules and their addresses are all made by brand/scripts/trim_fonts.py.
const FOLDER = join("public", "fonts");
const css = readFileSync(join("src", "app", "fonts.css"), "utf8");
const inCss = [...new Set([...css.matchAll(/url\("(\/fonts\/[^"]+)"\)/g)].map((m) => m[1]))];

describe("fonts", () => {
  it("has every file that the styles and the pages ask for, and no others", () => {
    const files = readdirSync(FOLDER).filter((file) => file.endsWith(".woff2")).map((file) => `/fonts/${file}`);
    expect(inCss.toSorted()).toEqual(files.toSorted());
    for (const file of [TEXT_FONT, HEADING_FONT, WORD_FONT, ...BANGLA_FONTS.map((font) => font.href)]) expect(inCss).toContain(file);
  });

  it("gives each file a new name when what is in it changes, because browsers keep fonts for a year", () => {
    for (const address of inCss) {
      const [, print] = /\.([0-9a-f]{8})\.woff2$/.exec(address)!;
      expect(createHash("sha256").update(readFileSync(join("public", address))).digest("hex").slice(0, 8), address).toBe(print);
    }
  });

  it("asks for the same Bangla file as the styles use on that kind of screen", () => {
    const fine = /@media (.+?) \{ :root \{ --tiro: "Tiro Bangla Phone"; /.exec(css)?.[1];
    const asOneRule = fine?.split(", ").map((part) => (part.includes(" and ") ? `(${part})` : part)).join(" or ");
    expect(BANGLA_FONTS.find((font) => font.href.includes("tiro-bangla-phone"))?.media).toBe(asOneRule);
    // On pages made for each visit React sends these in a header, where it writes a comma as %2C and browsers ignore the request.
    for (const { media } of BANGLA_FONTS) expect(media).not.toMatch(/[,;"']/);
  });

  it("comes with the licence of each font", () => {
    for (const font of ["GoogleSans", "GoogleSansFlex", "GoogleSansCode", "TiroBangla"]) expect(existsSync(join(FOLDER, `${font}-OFL.txt`)), font).toBe(true);
  });
});
