import { readFileSync } from "node:fs";
import { join } from "node:path";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { WAIT_FOR_LETTERS } from "@/lib/wait-for-letters";

/** Opens a page with the script at its top. `letters` settles when the fonts are in, or have failed; `after` is how long the styles took. */
function open({ letters = new Promise<void>(() => {}), hash = "", line = "4g", after = 900, hasFonts = true } = {}) {
  const notes = new Set<string>();
  const timers: { run: () => void; ms: number }[] = [];
  const asked: string[] = [];
  runInNewContext(WAIT_FOR_LETTERS, {
    document: {
      documentElement: { setAttribute: (name: string) => notes.add(name), removeAttribute: (name: string) => notes.delete(name) },
      fonts: hasFonts ? { load: (font: string) => { asked.push(font); return letters; } } : undefined,
    },
    location: { hash },
    navigator: { connection: { effectiveType: line } },
    performance: { now: () => after },
    getComputedStyle: () => ({ getPropertyValue: (name: string) => (name === "--tiro" ? '"Tiro Bangla Phone"' : "") }),
    setTimeout: (run: () => void, ms: number) => timers.push({ run, ms }),
  });
  return { hidden: () => notes.has("data-wait"), timers, asked };
}
const settled = () => new Promise((done) => setTimeout(done, 0));

describe("waiting for Tiro Bangla", () => {
  it("shows a Bangla page as soon as the font of this screen is in", async () => {
    let arrive = () => {};
    const page = open({ letters: new Promise<void>((done) => { arrive = done; }) });
    expect(page.asked).toEqual(['16px "Tiro Bangla Phone"', "16px 'Google Sans'"]);
    expect(page.hidden()).toBe(true);
    arrive();
    await settled();
    expect(page.hidden()).toBe(false);
  });

  it("never keeps a page hidden when the font fails or takes long", async () => {
    const failed = open({ letters: Promise.reject(new Error("no connection")) });
    await settled();
    expect(failed.hidden()).toBe(false);

    const slow = open();
    expect(slow.timers).toHaveLength(1);
    expect(slow.timers[0].ms).toBeLessThanOrEqual(400);
    slow.timers[0].run();
    expect(slow.hidden()).toBe(false);
  });

  it("doesn't wait on a weak signal, for a link to a part of the page, or in browsers that can't tell", () => {
    for (const page of [open({ after: 1500 }), open({ line: "3g" }), open({ line: "slow-2g" }), open({ hash: "#contact" }), open({ hasFonts: false })]) expect(page.hidden()).toBe(false);
  });

  it("has the rule that hides the page meanwhile", () => {
    expect(readFileSync(join("src", "app", "marketing.css"), "utf8")).toContain("html[data-wait] body { display: none; }");
  });
});
