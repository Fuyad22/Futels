import vm from "node:vm";
import { describe, expect, it } from "vitest";
import { scriptsAfterPaint } from "@/lib/paint-first";

const chunk = (name: string) => `/_next/static/chunks/${name}.js`;
const preload = (src: string) => `<link rel="preload" as="script" fetchPriority="low" href="${src}"/>`;
const script = (src: string) => `<script src="${src}" async=""></script>`;

// The shape of a page Next.js 16 builds: scripts in the head, the main one again in the body, the data after it.
const built = `<!DOCTYPE html><html><head>${preload(chunk("main"))}${script(chunk("a"))}${script(chunk("turbopack-b"))}${script(`${chunk("c")}?dpl=x&amp;y=1`)}`
  + `<script src="${chunk("old-browsers")}" noModule=""></script></head><body><main>Hello</main><script src="/domain-guard.js" defer=""></script>`
  + `<script id="_R_">start()</script>${script(chunk("main"))}<script>self.__next_f.push([1,"<script src=\\"/_next/static/chunks/a.js\\" async=\\"\\">"])</script></body></html>`;

/** Runs the page's own starter in a pretend browser; `paint()` says "the first words are on screen". */
function visit(page: string, { visible = true, tellsPaint = true } = {}) {
  const added: string[] = [];
  let paint = () => {};
  let later = () => {};
  const document = {
    visibilityState: visible ? "visible" : "hidden",
    createElement: () => ({ async: false, src: "" }),
    head: { appendChild: (s: { src: string; async: boolean }) => { expect(s.async).toBe(true); added.push(s.src); } },
  };
  class PerformanceObserver {
    static supportedEntryTypes = tellsPaint ? ["paint"] : ["mark"];
    constructor(private tell: (list: { getEntriesByName: (name: string) => string[] }, watcher: unknown) => void) {}
    observe() { paint = () => this.tell({ getEntriesByName: (name) => (name === "first-contentful-paint" ? [name] : []) }, this); }
    disconnect() { paint = () => {}; }
  }
  const window = { PerformanceObserver };
  const starter = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)![1];
  vm.runInNewContext(starter, { document, window, PerformanceObserver, setTimeout: (run: () => void) => { later = run; } });
  return { added, paint: () => paint(), fourSecondsLater: () => later() };
}

describe("the home page is drawn before its scripts start", () => {
  const page = scriptsAfterPaint(built)!;

  it("no longer fetches or runs a script from the page itself", () => {
    for (const src of [chunk("a"), chunk("turbopack-b"), `${chunk("c")}?dpl=x&amp;y=1`, chunk("main")]) {
      expect(page, src).not.toContain(preload(src));
      expect(page, src).not.toContain(script(src));
    }
  });

  it("leaves everything else on the page as it was", () => {
    expect(page).toContain(`<script src="${chunk("old-browsers")}" noModule=""></script>`);
    expect(page).toContain('<script src="/domain-guard.js" defer=""></script>');
    expect(page).toContain('<script id="_R_">start()</script>');
    expect(page).toContain('self.__next_f.push([1,"<script src=\\"/_next/static/chunks/a.js\\"');
    expect(page.endsWith("</script></body></html>")).toBe(true);
  });

  it("starts the scripts at the first paint, in the page's own order, and only once", () => {
    const browser = visit(page);
    expect(browser.added).toEqual([]);
    browser.paint();
    expect(browser.added).toEqual([chunk("a"), chunk("turbopack-b"), `${chunk("c")}?dpl=x&y=1`, chunk("main")]);
    browser.fourSecondsLater();
    expect(browser.added).toHaveLength(4);
  });

  it("doesn't wait forever for that paint", () => {
    const browser = visit(page);
    browser.fourSecondsLater();
    expect(browser.added).toHaveLength(4);
  });

  it("doesn't wait at all in a background tab or in a browser that can't tell when it has drawn", () => {
    expect(visit(page, { visible: false }).added).toHaveLength(4);
    expect(visit(page, { tellsPaint: false }).added).toHaveLength(4);
  });

  it("leaves a page alone that is already done or that it doesn't know", () => {
    expect(scriptsAfterPaint(page)).toBeNull();
    expect(scriptsAfterPaint("<html><body>Hello</body></html>")).toBeNull();
    expect(scriptsAfterPaint(built.replace('id="_R_"', 'id="other"'))).toBeNull();
  });
});
