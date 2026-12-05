import { describe, expect, it } from "vitest";
import { DEFAULT_TITLE_BN, pageMetadata } from "@/lib/seo";

describe("page metadata for search engines", () => {
  it("gives each page its own canonical address and both languages", () => {
    const meta = pageMetadata({ path: "/founder", title: "Founder" });
    expect(meta.alternates?.canonical).toBe("/en/founder");
    expect(meta.alternates?.languages).toEqual({ en: "/en/founder", bn: "/founder", "x-default": "/founder" });
    expect(meta.openGraph).toMatchObject({ url: "/en/founder", locale: "en_US", title: "Founder | Futels Technology" });
  });

  it("points Bangla pages at their plain address", () => {
    const meta = pageMetadata({ path: "/founder", title: "প্রতিষ্ঠাতা", lang: "bn" });
    expect(meta.alternates?.canonical).toBe("/founder");
    expect(meta.openGraph).toMatchObject({ locale: "bn_BD", alternateLocale: ["en_US"] });
  });

  it("uses the Bangla site title on the Bangla home page", () => {
    const meta = pageMetadata({ path: "/", lang: "bn" });
    expect(meta.alternates?.canonical).toBe("/");
    expect(meta.title).toEqual({ absolute: DEFAULT_TITLE_BN });
  });

  it("adds no language links to pages that are English only", () => {
    const meta = pageMetadata({ path: "/login", title: "Log in" });
    expect(meta.alternates?.languages).toBeUndefined();
  });

  it("always has a share image", () => {
    const meta = pageMetadata({ path: "/work", title: "Work" });
    expect(meta.openGraph?.images).toBeTruthy();
    expect(meta.twitter).toMatchObject({ card: "summary_large_image" });
  });
});
