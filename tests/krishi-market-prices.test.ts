import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseDamHome, parseList } from "@/lib/krishi/market-prices";

const home = readFileSync(new URL("./fixtures/dam-home.html", import.meta.url), "utf8");
const at = new Date("2026-12-15T05:00:00Z");

describe("Futels Agriculture market prices (DAM's home page)", () => {
  it("reads both Dhaka lists with their date and source", () => {
    const data = parseDamHome(home, at)!;
    expect(data).not.toBeNull();
    expect(data.date).toBe("2026-12-14");
    expect(data.fetchedAt).toBe("2026-12-15T05:00:00.000Z");
    expect(data.sourceUrl).toBe("https://dam.gov.bd/");
    expect(data.retail).toHaveLength(22);
    expect(data.wholesale).toHaveLength(5);
    expect(data.retail[0]).toEqual({ name: "চাল স্বর্না-মোটা", unit: "প্রতি কেজি", low: 45, high: 52, change: 0 });
  });

  it("keeps DAM's names, units, decimals and changes", () => {
    const { retail, wholesale } = parseDamHome(home, at)!;
    const byName = (list: typeof retail, name: string) => list.find((p) => p.name === name);
    expect(byName(retail, "পাজাম, ব্রি ধান ২৮, ব্রি ধান ২৯ - মাঝারি")).toMatchObject({ low: 52, high: 60 });
    expect(byName(retail, "আটা-খোলা")).toMatchObject({ low: 45, high: 50, change: -1.04 });
    expect(byName(retail, "পেঁয়াজ - দেশী")).toMatchObject({ change: 4.35 });
    expect(byName(retail, "সয়াবিন-খোলা")).toMatchObject({ unit: "১ লিটার", low: 187, high: 189 });
    expect(byName(retail, "সবজি - লাউ")).toMatchObject({ unit: "প্রতিটি" });
    expect(byName(retail, "মাছ - রুই(১.৫ কেজি হতে ৪ কেজি)")).toMatchObject({ unit: "প্রতি কেজি", low: 280, high: 500 });
    expect(byName(retail, "ডিম - ফার্ম সাদা/লাল")).toMatchObject({ low: 10.41, high: 11.67 });
    expect(byName(retail, "ফল - কলা(সাগর)")).toMatchObject({ unit: "প্রতি ৪ টি" });
    expect(byName(retail, "মাংস - ছাগল")).toMatchObject({ low: 1100, high: 1300 });
    expect(byName(wholesale, "চিনি - আমদানীকৃত(সাদা-খোলা)")).toMatchObject({ low: 101, high: 102 });
    expect(byName(wholesale, "পেঁয়াজ - দেশী")).toMatchObject({ low: 38, high: 55, change: 6.9 });
  });

  it("doesn't read past the price lists", () => {
    const { retail, wholesale } = parseDamHome(home, at)!;
    expect([...retail, ...wholesale].some((p) => p.name.includes("অফিস আদেশ") || p.name.includes("নোটিশ"))).toBe(false);
  });

  it("puts a range the right way round and accepts Latin digits", () => {
    expect(parseList("ডাল (প্রতি কেজি) : 120 - 110 ▲ 2.5 % | আলু (প্রতি কেজি) : ১,২০০ - ১,৩০০")).toEqual([
      { name: "ডাল", unit: "প্রতি কেজি", low: 110, high: 120, change: 2.5 },
      { name: "আলু", unit: "প্রতি কেজি", low: 1200, high: 1300, change: 0 },
    ]);
  });

  it("finds the lists in JSON embedded in the page too", () => {
    const escaped = JSON.stringify(home.match(/<div class="price-box">[\s\S]*<\/div>\s*<div class="notice">/)![0]).replace(
      /[ঀ-৿]/g,
      (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`,
    );
    const data = parseDamHome(`<html><body><div id="app"></div><script>self.__data=${escaped}</script></body></html>`, at);
    expect(data?.retail).toHaveLength(22);
  });

  it("gives nothing for a page without the lists", () => {
    expect(parseDamHome("<html><body><h1>অনুরোধ করা পৃষ্ঠাটি খুঁজে পাওয়া যায়নি</h1></body></html>", at)).toBeNull();
    // Too few prices to trust.
    const short = home.replace(/<div class="marquee"><p>[^]*?<\/p>/, '<div class="marquee"><p>চাল (প্রতি কেজি) : ৪৫ - ৫২</p>');
    expect(parseDamHome(short, at)).toBeNull();
  });
});
