import { describe, expect, it } from "vitest";
import { adminEmails, isAdmin } from "@/lib/admin";
import { localizeNews, slugify, sortNews, toParagraphs, type NewsPost } from "@/lib/news";
import { newsEmail } from "@/lib/news-email";
import { imageType, isAllowedLink, parseNewsForm } from "@/lib/news-form";
import { builtInNews, correctedBody, uploadedImageId } from "@/lib/news-store";

const form = (values: Record<string, string>) => (name: string) => values[name] ?? "";

const good = {
  topic: "Futels AI",
  date: "2026-12-05",
  slug: "",
  title_en: "Futels AI gets a new model!",
  summary_en: "A short summary.",
  body_en: "First paragraph.\n\nSecond paragraph.\r\n\r\n  \n",
};

describe("news form", () => {
  it("reads a good post, making the address from the English title", () => {
    const parsed = parseNewsForm(form(good), true);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.value.slug).toBe("futels-ai-gets-a-new-model");
    expect(parsed.value.body.en).toEqual(["First paragraph.", "Second paragraph."]);
    expect(parsed.value.body.bn).toEqual([]);
    expect(parsed.value.link).toBeUndefined();
    expect(parsed.value.image).toBeUndefined();
  });

  it("lets a draft be just a title, but not a public post", () => {
    const draft = { topic: "Company", date: "2026-12-05", title_en: "Idea" };
    expect(parseNewsForm(form(draft), false).ok).toBe(true);
    const published = parseNewsForm(form(draft), true);
    expect(published.ok).toBe(false);
    if (!published.ok) expect(Object.keys(published.errors).sort()).toEqual(["body_en", "summary_en"]);
  });

  it("refuses bad addresses, dates, topics and lengths", () => {
    const parsed = parseNewsForm(form({ ...good, slug: "Bad Slug", date: "2026-02-30", topic: "Nope", title_bn: "ক".repeat(161) }), true);
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(Object.keys(parsed.errors).sort()).toEqual(["date", "slug", "title_bn", "topic"]);
    // A Bangla-only title can't make an address by itself.
    const bangla = parseNewsForm(form({ ...good, title_en: "", title_bn: "খবর" }), false);
    expect(bangla.ok).toBe(false);
  });

  it("checks the button and the picture", () => {
    const withLink = parseNewsForm(form({ ...good, link_href: "/futels-ai", link_label_en: "Try it" }), true);
    expect(withLink.ok && withLink.value.link).toEqual({ href: "/futels-ai", label: { en: "Try it", bn: "" } });
    for (const href of ["//evil.com", "javascript:alert(1)", "http://plain.example", "/a b"]) {
      expect(isAllowedLink(href), href).toBe(false);
    }
    expect(isAllowedLink("https://github.com/x")).toBe(true);
    const noLabel = parseNewsForm(form({ ...good, link_href: "/futels-ai" }), true);
    expect(!noLabel.ok && noLabel.errors.link_label_en).toBeTruthy();

    const picture = { image_src: `/news-images/${"a".repeat(24)}`, image_width: "1600", image_height: "900", image_alt_en: "A photo" };
    const withImage = parseNewsForm(form({ ...good, ...picture }), true);
    expect(withImage.ok && withImage.value.image?.width).toBe(1600);
    for (const src of ["https://evil.com/x.jpg", "/news-images/../x", "//x.jpg"]) {
      const bad = parseNewsForm(form({ ...good, ...picture, image_src: src }), true);
      expect(!bad.ok && bad.errors.image_src, src).toBeTruthy();
    }
    const noAlt = parseNewsForm(form({ ...good, ...picture, image_alt_en: "" }), true);
    expect(!noAlt.ok && noAlt.errors.image_alt_en).toBeTruthy();
    // A picture already on the site (a built-in post's) stays allowed.
    expect(parseNewsForm(form({ ...good, ...picture, image_src: "/team/fuyad-hassan.jpg" }), true).ok).toBe(true);
  });

  it("knows a picture by its first bytes", () => {
    expect(imageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0]))).toBe("image/jpeg");
    expect(imageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]))).toBe("image/png");
    expect(imageType(new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 "))).toBe("image/webp");
    expect(imageType(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
  });

  it("makes addresses and paragraphs", () => {
    expect(slugify("  Café — Futels 2.0 opens  ")).toBe("cafe-futels-2-0-opens");
    expect(slugify("খবর")).toBe("");
    expect(toParagraphs("a\n\n\nb\nc")).toEqual(["a", "b\nc"]);
  });
});

describe("news posts", () => {
  const post: NewsPost = {
    id: "x",
    slug: "hello",
    date: "2026-12-05",
    topic: "Company",
    title: { en: "Hello <world>", bn: "হ্যালো" },
    summary: { en: "Summary & more", bn: "" },
    body: { en: ["One"], bn: [] },
    status: "published",
    updatedAt: "2026-12-05T10:00:00.000Z",
  };

  it("shows Bangla where it is written and English elsewhere", () => {
    const bn = localizeNews(post, "bn");
    expect(bn.title).toBe("হ্যালো");
    expect(bn.summary).toBe("Summary & more");
    expect(bn.body).toEqual(["One"]);
    expect(localizeNews(post, "en").title).toBe("Hello <world>");
  });

  it("sorts newest first", () => {
    const older = { ...post, date: "2026-11-01" };
    const sameDayLater = { ...post, publishedAt: "2026-12-05T12:00:00.000Z" };
    expect(sortNews([older, post, sameDayLater])).toEqual([sameDayLater, post, older]);
  });

  it("emails each person in their language, escaped, with their own unsubscribe link", () => {
    const en = newsEmail(post, "en", "tok");
    expect(en.subject).toBe("Hello <world>");
    expect(en.html).toContain("Hello &lt;world&gt;");
    expect(en.html).toContain("Summary &amp; more");
    expect(en.html).toContain("https://www.futels.com/en/news/hello");
    expect(en.headers["List-Unsubscribe"]).toBe("<https://www.futels.com/api/news/unsubscribe?token=tok>");
    const bn = newsEmail(post, "bn", "tok");
    expect(bn.subject).toBe("হ্যালো");
    expect(bn.text).toContain("https://www.futels.com/news/hello");
  });

  it("turns the built-in posts into stored ones, with Bangla from the dictionary", () => {
    const posts = builtInNews();
    expect(posts.length).toBeGreaterThan(5);
    const founder = posts.find((p) => p.slug === "meet-the-founder-fuyad-hassan");
    expect(founder?.image?.src).toBe("/team/fuyad-hassan.jpg");
    expect(posts.every((p) => p.status === "published" && p.title.en)).toBe(true);
    // Most of them have Bangla already.
    expect(posts.filter((p) => p.title.bn).length).toBeGreaterThan(posts.length / 2);
  });

  it("reads a stored paragraph that is no longer right as what it says now", () => {
    const now = builtInNews().find((p) => p.slug === "futels-ai-early-access")!.body;
    const stored = {
      en: [...now.en.slice(0, -1), "Chats stay in your own browser. AI can make mistakes, so check important answers before you use them."],
      bn: [...now.bn.slice(0, -1), "আপনার চ্যাট থাকে আপনার নিজের ব্রাউজারেই। AI ভুল করতে পারে, তাই জরুরি উত্তর ব্যবহারের আগে একবার মিলিয়ে নিন।"],
    };
    expect(stored).not.toEqual(now);
    expect(correctedBody(stored)).toEqual(now);
    // Everything else stays as it was written, and a post without Bangla stays without it.
    expect(correctedBody(now)).toEqual(now);
    expect(correctedBody({ en: ["One"], bn: [] })).toEqual({ en: ["One"], bn: [] });
  });

  it("only treats its own uploads as uploads", () => {
    expect(uploadedImageId(`/news-images/${"b".repeat(24)}`)).toBe("b".repeat(24));
    expect(uploadedImageId("/team/fuyad-hassan.jpg")).toBeNull();
    expect(uploadedImageId(undefined)).toBeNull();
  });
});

describe("admin", () => {
  it("lets in only listed, confirmed email addresses", () => {
    const env = " Owner@Example.com , second@example.com ,";
    expect(adminEmails(env)).toEqual(["owner@example.com", "second@example.com"]);
    expect(isAdmin({ verifiedEmails: ["owner@example.com"] }, env)).toBe(true);
    // Any confirmed address on the account counts, not just the main one.
    expect(isAdmin({ verifiedEmails: ["other@gmail.com", "second@example.com"] }, env)).toBe(true);
    expect(isAdmin({ verifiedEmails: ["someone@example.com"] }, env)).toBe(false);
    expect(isAdmin({ verifiedEmails: [] }, env)).toBe(false);
    expect(isAdmin({ verifiedEmails: ["owner@example.com"] }, "")).toBe(false);
    expect(isAdmin(null, env)).toBe(false);
  });

  it("reads the list however it was typed", () => {
    expect(adminEmails('"a@x.com"; b@y.com,	<C@Z.com>  d@w.com')).toEqual(["a@x.com", "b@y.com", "c@z.com", "d@w.com"]);
    expect(adminEmails("ADMIN_EMAILS")).toEqual([]);
  });
});
