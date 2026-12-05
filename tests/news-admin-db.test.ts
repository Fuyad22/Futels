import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

// The admin dashboard's actions against a real MongoDB, with the login check, Next's cache/redirect and the
// email service replaced. Runs only when TEST_MONGODB_URI points at a throwaway database, e.g.
//   mongod --dbpath <empty folder> --port 27099
//   TEST_MONGODB_URI=mongodb://127.0.0.1:27099 npx vitest run tests/news-admin-db.test.ts
// Never point it at a real database: it deletes what it finds.
const uri = process.env.TEST_MONGODB_URI;

const batchSend = vi.fn(async (emails: unknown[]) => ({ data: { data: emails.map((_, i) => ({ id: String(i) })) }, error: null }));
vi.mock("resend", () => ({ Resend: class { batch = { send: batchSend }; } }));
const admin = { id: "u", email: "admin@example.com" };
vi.mock("@/lib/admin", () => ({ assertAdmin: async () => admin, signedInAdmin: async () => admin }));
const updateTag = vi.fn();
vi.mock("next/cache", () => ({ updateTag: (tag: string) => updateTag(tag), unstable_cache: (fn: () => unknown) => fn }));
class Redirect extends Error {}
vi.mock("next/navigation", () => ({ redirect: (to: string) => { throw new Redirect(to); } }));

describe.skipIf(!uri)("news admin with a database", async () => {
  process.env.MONGODB_URI = uri;
  process.env.MONGODB_DB = "futels_news_test";
  process.env.RESEND_API_KEY = "re_test";
  process.env.EMAIL_FROM = "Futels <news@example.com>";
  const { getDb } = await import("@/lib/mongodb");
  const actions = await import("@/lib/news-admin-actions");
  const store = await import("@/lib/news-store");

  beforeAll(async () => {
    await (await getDb()).dropDatabase();
  });
  afterAll(async () => {
    await (await getDb()).dropDatabase();
  });

  const form = (values: Record<string, string>) => {
    const data = new FormData();
    for (const [k, v] of Object.entries(values)) data.set(k, v);
    return data;
  };
  const base = { topic: "Futels AI", date: "2026-12-05", title_en: "A brand new post", title_bn: "নতুন পোস্ট", summary_en: "Summary.", body_en: "Hello.\n\nWorld." };
  const idle = { status: "idle" } as const;

  it("copies the built-in posts in once, and publishes only what is published", async () => {
    const published = await store.publishedNews();
    expect(published.length).toBe(store.builtInNews().length);
    expect((await store.allNews()).length).toBe(published.length);
  });

  let id = "";
  it("saves a draft (not on the site), then publishes it", async () => {
    const created = await actions.saveNewsAction(idle, form({ ...base, id: "", intent: "save" })).catch((e) => e);
    expect(created).toBeInstanceOf(Redirect);
    id = /\/admin\/news\/([a-f0-9]{24})\?created=draft/.exec((created as Error).message)![1];
    const draft = await store.newsById(id);
    expect(draft).toMatchObject({ status: "draft", slug: "a-brand-new-post" });
    expect(draft?.publishedAt).toBeUndefined();
    expect((await store.publishedNews()).some((p) => p.id === id)).toBe(false);

    const result = await actions.saveNewsAction(idle, form({ ...base, id, slug: "a-brand-new-post", intent: "publish" }));
    expect(result).toMatchObject({ status: "saved", message: "Published. It's live on the site now." });
    const live = (await store.publishedNews())[0];
    expect(live).toMatchObject({ id, status: "published", title: { en: "A brand new post", bn: "নতুন পোস্ট" } });
    expect(live.publishedAt).toBeTruthy();
    expect(updateTag).toHaveBeenCalledWith("news");
  });

  it("keeps a published post's address, and refuses one already in use", async () => {
    const moved = await actions.saveNewsAction(idle, form({ ...base, id, slug: "another-address", intent: "save" }));
    expect(moved.status === "error" && moved.errors?.slug).toMatch(/can't change/);
    const taken = await actions.saveNewsAction(idle, form({ ...base, slug: "futels-ai-early-access", id: "", intent: "save" }));
    expect(taken.status === "error" && taken.errors?.slug).toMatch(/already uses/);
    const incomplete = await actions.saveNewsAction(idle, form({ ...base, id, slug: "a-brand-new-post", summary_en: "", intent: "save" }));
    expect(incomplete.status === "error" && incomplete.errors?.summary_en).toBeTruthy();
  });

  it("stores a picture and removes it when it's replaced", async () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
    const upload = form({ width: "800", height: "600" });
    upload.set("file", new Blob([png], { type: "image/png" }), "x.png");
    const uploaded = await actions.uploadNewsImageAction(upload);
    expect(uploaded.ok).toBe(true);
    if (!uploaded.ok) return;
    const fake = form({ width: "800", height: "600" });
    fake.set("file", new Blob(["<svg/>"], { type: "image/png" }), "x.png");
    expect(await actions.uploadNewsImageAction(fake)).toMatchObject({ ok: false });

    const picture = { image_src: uploaded.src, image_width: "800", image_height: "600", image_alt_en: "A picture" };
    expect(await actions.saveNewsAction(idle, form({ ...base, ...picture, id, slug: "a-brand-new-post", intent: "save" }))).toMatchObject({ status: "saved" });
    expect((await store.newsImage(store.uploadedImageId(uploaded.src)!))?.type).toBe("image/png");
    await actions.saveNewsAction(idle, form({ ...base, id, slug: "a-brand-new-post", intent: "save" }));
    expect(await store.newsImage(store.uploadedImageId(uploaded.src)!)).toBeNull();
  });

  it("emails a published post once, to confirmed subscribers only, each in their language", async () => {
    const db = await getDb();
    await db.collection("news_subscribers").insertMany([
      { email: "a@example.com", lang: "bn", status: "confirmed", unsubscribeToken: "t1" },
      { email: "b@example.com", lang: "en", status: "confirmed", unsubscribeToken: "t2" },
      { email: "c@example.com", lang: "en", status: "pending", unsubscribeToken: "t3" },
    ]);
    expect(await actions.sendNewsEmailAction(idle, form({ id }))).toMatchObject({ status: "error" }); // not confirmed
    const sent = await actions.sendNewsEmailAction(idle, form({ id, confirm: "yes" }));
    expect(sent).toEqual({ status: "sent", sent: 2, total: 2 });
    const emails = batchSend.mock.calls[0][0] as { to: string; subject: string }[];
    expect(emails.map((e) => [e.to, e.subject])).toEqual([["a@example.com", "নতুন পোস্ট"], ["b@example.com", "A brand new post"]]);
    expect((await store.newsById(id))?.emailed).toMatchObject({ status: "sent", sent: 2, total: 2 });
    const again = await actions.sendNewsEmailAction(idle, form({ id, confirm: "yes" }));
    expect(again).toMatchObject({ status: "error", message: "This post has already been emailed." });
    expect(batchSend).toHaveBeenCalledTimes(1);
    // Saving the post later keeps the record that it was emailed.
    await actions.saveNewsAction(idle, form({ ...base, id, slug: "a-brand-new-post", intent: "save" }));
    expect((await store.newsById(id))?.emailed?.status).toBe("sent");
  });

  it("unpublishes and deletes", async () => {
    expect(await actions.saveNewsAction(idle, form({ ...base, id, slug: "a-brand-new-post", intent: "unpublish" }))).toMatchObject({ status: "saved" });
    expect((await store.publishedNews()).some((p) => p.id === id)).toBe(false);
    const deleted = await actions.deleteNewsAction(form({ id })).catch((e) => e);
    expect((deleted as Error).message).toBe("/admin/news?deleted=1");
    expect(await store.newsById(id)).toBeNull();
    // Deleting doesn't bring the built-in posts back a second time.
    expect((await store.allNews()).length).toBe(store.builtInNews().length);
  });
});
