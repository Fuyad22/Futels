"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { Resend } from "resend";
import { assertAdmin, signedInAdmin } from "./admin";
import { isDatabaseConfigured } from "./mongodb";
import type { NewsPost } from "./news";
import { newsEmail } from "./news-email";
import { imageType, parseNewsForm, type FieldErrors } from "./news-form";
import {
  NEWS_TAG,
  claimNewsEmail,
  deleteNews,
  deleteNewsImage,
  finishNewsEmail,
  insertNews,
  newsById,
  replaceNews,
  saveNewsImage,
} from "./news-store";
import { confirmedNewsSubscribers } from "./news-subscribers";

// The admin dashboard's actions (app/admin/news). Each one checks that an admin is signed in first.

export type SaveNewsState =
  | { status: "idle" }
  | { status: "saved"; message: string; at: number }
  | { status: "error"; message: string; errors?: FieldErrors; at: number };

// Signed out while editing (the login ran out): say so, and keep what was typed on screen.
const SIGNED_OUT = "You've been signed out. Sign in again in a new tab (futels.com/login), then come back here and try again.";

const NO_DATABASE = "There is no database connected here, so posts can't be saved. (On futels.com this works.)";

const isDuplicateKey = (error: unknown) => (error as { code?: number })?.code === 11000;

/** Save, publish or unpublish a post (the button pressed says which: intent = save | publish | unpublish). */
export async function saveNewsAction(_previous: SaveNewsState, formData: FormData): Promise<SaveNewsState> {
  const at = Date.now();
  if (!(await signedInAdmin())) return { status: "error", message: SIGNED_OUT, at };
  if (!isDatabaseConfigured()) return { status: "error", message: NO_DATABASE, at };

  const get = (name: string) => {
    const value = formData.get(name);
    return typeof value === "string" ? value : "";
  };
  const id = get("id");
  const intent = get("intent");
  const existing = id ? await newsById(id) : null;
  if (id && !existing) return { status: "error", message: "This post no longer exists. It may have been deleted.", at };

  const status: NewsPost["status"] = intent === "publish" ? "published" : intent === "unpublish" ? "draft" : (existing?.status ?? "draft");
  const parsed = parseNewsForm(get, status === "published");
  if (!parsed.ok) {
    return { status: "error", message: "Please fix the marked fields.", errors: parsed.errors, at };
  }
  const fields = parsed.value;

  // A published post's address is out in the world (search results, shared links, emails): it stays.
  if (existing?.publishedAt && fields.slug !== existing.slug) {
    return {
      status: "error",
      message: "Please fix the marked fields.",
      errors: { slug: "This post has been published, so its web address can't change." },
      at,
    };
  }

  const now = new Date().toISOString();
  const post: Omit<NewsPost, "id"> = {
    ...fields,
    status,
    updatedAt: now,
    ...(existing?.publishedAt || status === "published" ? { publishedAt: existing?.publishedAt ?? now } : {}),
    ...(existing?.emailed ? { emailed: existing.emailed } : {}),
  };

  let savedId = id;
  try {
    if (existing) await replaceNews(id, post);
    else savedId = await insertNews(post);
  } catch (error) {
    if (isDuplicateKey(error)) {
      return { status: "error", message: "Please fix the marked fields.", errors: { slug: "Another post already uses this web address." }, at };
    }
    console.error("News: couldn't save a post", error);
    return { status: "error", message: "The post couldn't be saved. Please try again.", at };
  }

  // A picture that was replaced or removed isn't needed any more.
  if (existing?.image && existing.image.src !== post.image?.src) await deleteNewsImage(existing.image.src).catch(() => {});

  updateTag(NEWS_TAG);
  if (!existing) redirect(`/admin/news/${savedId}?created=${status === "published" ? "published" : "draft"}`);

  const message =
    intent === "publish" ? (existing.status === "published" ? "Saved. The changes are live." : "Published. It's live on the site now.")
    : intent === "unpublish" ? "Unpublished. It's off the site and saved as a draft."
    : status === "published" ? "Saved. The changes are live."
    : "Draft saved.";
  return { status: "saved", message, at };
}

/** Delete a post for good (the form asks first). */
export async function deleteNewsAction(formData: FormData): Promise<void> {
  await assertAdmin();
  const id = formData.get("id");
  if (typeof id !== "string") return;
  const deleted = await deleteNews(id);
  if (deleted?.image) await deleteNewsImage(deleted.image.src).catch(() => {});
  updateTag(NEWS_TAG);
  redirect("/admin/news?deleted=1");
}

export type UploadImageResult = { ok: true; src: string; width: number; height: number } | { ok: false; error: string };

const MAX_IMAGE_BYTES = 1_500_000;

/** Store a picture for a post. The browser has already shrunk it (components/admin/news-editor.tsx). */
export async function uploadNewsImageAction(formData: FormData): Promise<UploadImageResult> {
  if (!(await signedInAdmin())) return { ok: false, error: SIGNED_OUT };
  if (!isDatabaseConfigured()) return { ok: false, error: NO_DATABASE };
  const file = formData.get("file");
  if (!(file instanceof Blob) || file.size === 0) return { ok: false, error: "Choose a picture first." };
  if (file.size > MAX_IMAGE_BYTES) return { ok: false, error: "That picture is too big even after shrinking it. Try another one." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = imageType(bytes);
  if (!type) return { ok: false, error: "Use a JPG, PNG or WebP picture." };
  const width = Math.round(Number(formData.get("width")));
  const height = Math.round(Number(formData.get("height")));
  if (![width, height].every((n) => Number.isInteger(n) && n > 0 && n <= 6000)) return { ok: false, error: "That picture couldn't be read. Try another one." };
  try {
    return { ok: true, src: await saveNewsImage(bytes, type, width, height), width, height };
  } catch (error) {
    console.error("News: couldn't store a picture", error);
    return { ok: false, error: "The picture couldn't be saved. Please try again." };
  }
}

export type SendNewsState =
  | { status: "idle" }
  | { status: "sent"; sent: number; total: number }
  | { status: "error"; message: string; at: number };

/** Email a published post to everyone on the news list. Once per post; the form asks to confirm first. */
export async function sendNewsEmailAction(_previous: SendNewsState, formData: FormData): Promise<SendNewsState> {
  const at = Date.now();
  const fail = (message: string): SendNewsState => ({ status: "error", message, at });
  if (!(await signedInAdmin())) return fail(SIGNED_OUT);
  if (formData.get("confirm") !== "yes") return fail("Tick the box to confirm first.");
  if (!isDatabaseConfigured()) return fail(NO_DATABASE);
  const from = process.env.EMAIL_FROM;
  if (!process.env.RESEND_API_KEY || !from) return fail("Email isn't set up here (RESEND_API_KEY and EMAIL_FROM are needed).");

  const id = formData.get("id");
  const post = typeof id === "string" ? await newsById(id) : null;
  if (!post) return fail("This post no longer exists.");
  if (post.status !== "published") return fail("Publish the post before emailing it.");
  if (post.emailed) return fail("This post has already been emailed.");

  const people = await confirmedNewsSubscribers();
  if (people.length === 0) return fail("Nobody has confirmed the news email list yet, so there's no one to send it to.");
  // Claimed before sending, so a second click (or a second tab) can never send it twice.
  if (!(await claimNewsEmail(post.id, people.length))) return fail("This post has already been emailed.");

  const resend = new Resend(process.env.RESEND_API_KEY);
  let sent = 0;
  for (let i = 0; i < people.length; i += 100) {
    const chunk = people.slice(i, i + 100);
    try {
      const { error } = await resend.batch.send(
        chunk.map((person) => ({ from, to: person.email, ...newsEmail(post, person.lang, person.unsubscribeToken) })),
        { idempotencyKey: `news-${post.id}-${i}` },
      );
      if (error) console.error("News email: Resend refused a batch", error);
      else sent += chunk.length;
    } catch (error) {
      console.error("News email: a batch failed", error);
    }
  }
  await finishNewsEmail(post.id, sent, people.length);
  updateTag(NEWS_TAG);
  return { status: "sent", sent, total: people.length };
}
