"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { DeleteNewsButton, NewsEmailPanel } from "@/components/admin/news-email-panel";
import { ArrowLeftIcon, CheckIcon, LockIcon } from "@/components/icons";
import { cn } from "@/lib/cn";
import { NEWS_TOPICS, slugify, type NewsPost } from "@/lib/news";
import { saveNewsAction, uploadNewsImageAction, type SaveNewsState } from "@/lib/news-admin-actions";
import { LIMITS } from "@/lib/news-form";

// The admin dashboard's post editor (app/admin/news/new and app/admin/news/[id]). Every field is kept in state
// and sent with the button pressed (Save, Publish, Unpublish), so a mistake in the form never clears what was
// typed. Checked again on the server (lib/news-form.ts).

type Fields = {
  topic: string;
  date: string;
  slug: string;
  title_en: string;
  title_bn: string;
  summary_en: string;
  summary_bn: string;
  body_en: string;
  body_bn: string;
  link_href: string;
  link_label_en: string;
  link_label_bn: string;
  image_src: string;
  image_width: string;
  image_height: string;
  image_alt_en: string;
  image_alt_bn: string;
};

function fieldsOf(post: NewsPost | null, today: string): Fields {
  return {
    topic: post?.topic ?? "Company",
    date: post?.date ?? today,
    slug: post?.slug ?? "",
    title_en: post?.title.en ?? "",
    title_bn: post?.title.bn ?? "",
    summary_en: post?.summary.en ?? "",
    summary_bn: post?.summary.bn ?? "",
    body_en: post?.body.en.join("\n\n") ?? "",
    body_bn: post?.body.bn.join("\n\n") ?? "",
    link_href: post?.link?.href ?? "",
    link_label_en: post?.link?.label.en ?? "",
    link_label_bn: post?.link?.label.bn ?? "",
    image_src: post?.image?.src ?? "",
    image_width: post?.image ? String(post.image.width) : "",
    image_height: post?.image ? String(post.image.height) : "",
    image_alt_en: post?.image?.alt.en ?? "",
    image_alt_bn: post?.image?.alt.bn ?? "",
  };
}

const card = "rounded-[22px] bg-surface p-5 shadow-[0_1px_2px_rgba(20,20,30,0.04),0_18px_40px_-30px_rgba(20,20,30,0.3)] sm:p-6";
const control =
  "w-full rounded-xl border border-line bg-white px-3.5 text-[15px] text-ink outline-none transition placeholder:text-muted/70 focus:border-ink focus:ring-2 focus:ring-ink/10 aria-[invalid=true]:border-[#b3261e] aria-[invalid=true]:ring-[#b3261e]/10";
const input = `${control} h-11`;
const area = `${control} py-2.5 leading-relaxed [field-sizing:content]`;

function Field({ label, hint, error, count, children, htmlFor }: { label: string; hint?: ReactNode; error?: string; count?: [number, number]; children: ReactNode; htmlFor: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={htmlFor} className="text-[14px] font-medium text-ink">{label}</label>
        {count && <span className={cn("text-[12px] tabular-nums", count[0] > count[1] ? "font-semibold text-[#b3261e]" : "text-muted")}>{count[0]}/{count[1]}</span>}
      </div>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="text-[13px] text-[#b3261e]">{error}</p>
      ) : hint ? (
        <p className="text-[13px] text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

/** Shrinks a photo in the browser (at most 1600 px wide, under ~900 KB) before it is uploaded. */
async function shrinkImage(file: File): Promise<{ blob: Blob; width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  const attempts: [number, number][] = [[1600, 0.85], [1600, 0.72], [1200, 0.72], [1000, 0.65]];
  let last: { blob: Blob; width: number; height: number } | null = null;
  for (const [maxWidth, quality] of attempts) {
    const scale = Math.min(1, maxWidth / bitmap.width);
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no canvas");
    ctx.drawImage(bitmap, 0, 0, width, height);
    const toBlob = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
    // WebP where the browser can make it (smaller), JPEG otherwise.
    let blob = await toBlob("image/webp");
    if (!blob || blob.type !== "image/webp") blob = await toBlob("image/jpeg");
    if (!blob) throw new Error("no image");
    last = { blob, width, height };
    if (blob.size <= 900_000) break;
  }
  bitmap.close();
  return last!;
}

type Lang = "en" | "bn";
const LANG_FIELDS: Record<Lang, (keyof Fields)[]> = {
  en: ["title_en", "summary_en", "body_en"],
  bn: ["title_bn", "summary_bn", "body_bn"],
};

type EmailInfo = Omit<Parameters<typeof NewsEmailPanel>[0], "id" | "published" | "dirty">;

export function NewsEditor({
  post,
  today,
  databaseReady,
  notice,
  email,
}: {
  post: NewsPost | null;
  today: string;
  databaseReady: boolean;
  notice?: string;
  /** For a saved post: the "Email to subscribers" panel. */
  email?: EmailInfo;
}) {
  const router = useRouter();
  const [fields, setFields] = useState<Fields>(() => fieldsOf(post, today));
  const [saved, setSaved] = useState<Fields>(() => fieldsOf(post, today));
  const [slugTouched, setSlugTouched] = useState(Boolean(post));
  const [lang, setLang] = useState<Lang>("en");
  const [state, formAction, pending] = useActionState<SaveNewsState, FormData>(saveNewsAction, { status: "idle" });
  const [pendingIntent, setPendingIntent] = useState<string | null>(null);
  const [upload, setUpload] = useState<{ busy: boolean; error?: string }>({ busy: false });
  const fileRef = useRef<HTMLInputElement>(null);
  const [seenAt, setSeenAt] = useState(0);
  // What the last Save/Publish sent (it becomes the saved version once the server says so).
  const [submitted, setSubmitted] = useState<Fields>(() => fieldsOf(post, today));

  const published = post?.status === "published";
  const slugLocked = Boolean(post?.publishedAt);
  const dirty = (Object.keys(fields) as (keyof Fields)[]).some((key) => fields[key] !== saved[key]);
  const errors = state.status === "error" ? (state.errors ?? {}) : {};

  // A new answer from the server: after a save the form is no longer "unsaved"; after an error, show the language
  // tab with the first marked field. (Adjusted while rendering, React's pattern for state that follows other state.)
  if ((state.status === "saved" || state.status === "error") && state.at !== seenAt) {
    setSeenAt(state.at);
    if (state.status === "saved") setSaved(submitted);
    else if (state.errors) {
      const first = Object.keys(state.errors)[0] ?? "";
      if (LANG_FIELDS.bn.includes(first as keyof Fields)) setLang("bn");
      else if (LANG_FIELDS.en.includes(first as keyof Fields)) setLang("en");
    }
  }

  // After a save, read the page again (its status and buttons come from the server).
  useEffect(() => {
    if (state.status === "saved") router.refresh();
  }, [state, router]);

  // Leaving with unsaved changes asks first.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = (name: keyof Fields) => (event: { target: { value: string } }) => {
    const value = event.target.value;
    setFields((current) => {
      const next = { ...current, [name]: value };
      // The web address follows the English title until it is edited by hand (or the post has been published).
      if (name === "title_en" && !slugTouched && !slugLocked) next.slug = slugify(value);
      return next;
    });
  };

  function submit(intent: "save" | "publish" | "unpublish") {
    if (pending) return;
    if (intent === "unpublish" && !window.confirm("Take this post off the site? It stays here as a draft.")) return;
    const data = new FormData();
    for (const [key, value] of Object.entries(fields)) data.set(key, value);
    data.set("id", post?.id ?? "");
    data.set("intent", intent);
    setPendingIntent(intent);
    setSubmitted(fields);
    startTransition(() => formAction(data));
  }

  async function chooseImage(file: File | undefined) {
    if (!file) return;
    setUpload({ busy: true });
    try {
      const { blob, width, height } = await shrinkImage(file);
      const data = new FormData();
      data.set("file", blob, blob.type === "image/webp" ? "picture.webp" : "picture.jpg");
      data.set("width", String(width));
      data.set("height", String(height));
      const result = await uploadNewsImageAction(data);
      if (!result.ok) return setUpload({ busy: false, error: result.error });
      setFields((current) => ({ ...current, image_src: result.src, image_width: String(result.width), image_height: String(result.height) }));
      setUpload({ busy: false });
    } catch {
      setUpload({ busy: false, error: "That picture couldn't be read here. Use a JPG or PNG photo." });
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const removeImage = () => setFields((current) => ({ ...current, image_src: "", image_width: "", image_height: "", image_alt_en: "", image_alt_bn: "" }));

  const bnFilled = LANG_FIELDS.bn.filter((key) => fields[key].trim()).length;
  const langHasError = (l: Lang) => Object.keys(errors).some((key) => key.endsWith(`_${l}`) && (LANG_FIELDS[l] as string[]).includes(key));
  const message = state.status === "saved" || state.status === "error" ? state.message : notice;
  const messageIsError = state.status === "error";
  const viewUrl = (l: Lang) => `${l === "en" ? "/en" : ""}/news/${post?.slug}`;

  const props = (name: keyof Fields) => ({
    id: name,
    name,
    value: fields[name],
    onChange: set(name),
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
  });

  const actions = (
    <>
      {post && (
        <a
          href={published ? viewUrl(lang) : `/admin/news/${post.id}/preview?lang=${lang}`}
          target="_blank"
          rel="noopener"
          className="inline-flex h-10 items-center rounded-full px-4 text-[14px] font-semibold text-ink transition hover:bg-black/[0.04]"
        >
          {published ? "View on site" : "Preview"}
        </a>
      )}
      {published ? (
        <>
          <button type="button" onClick={() => submit("unpublish")} disabled={pending || !databaseReady} className="inline-flex h-10 items-center rounded-full border border-black/15 px-4 text-[14px] font-semibold text-ink transition hover:bg-black/[0.03] disabled:opacity-50">
            {pending && pendingIntent === "unpublish" ? "Unpublishing…" : "Unpublish"}
          </button>
          <button type="button" onClick={() => submit("save")} disabled={pending || !databaseReady} className="inline-flex h-10 items-center rounded-full bg-ink px-5 text-[14px] font-semibold text-white transition hover:opacity-90 disabled:opacity-50">
            {pending && pendingIntent === "save" ? "Saving…" : "Save changes"}
          </button>
        </>
      ) : (
        <>
          <button type="button" onClick={() => submit("save")} disabled={pending || !databaseReady} className="inline-flex h-10 items-center rounded-full border border-black/15 px-4 text-[14px] font-semibold text-ink transition hover:bg-black/[0.03] disabled:opacity-50">
            {pending && pendingIntent === "save" ? "Saving…" : "Save draft"}
          </button>
          <button type="button" onClick={() => submit("publish")} disabled={pending || !databaseReady} className="inline-flex h-10 items-center rounded-full bg-ink px-5 text-[14px] font-semibold text-white transition hover:opacity-90 disabled:opacity-50">
            {pending && pendingIntent === "publish" ? "Publishing…" : "Publish"}
          </button>
        </>
      )}
    </>
  );

  return (
    <div className="flex flex-col gap-6 pb-20 sm:pb-0">
      {/* top: back, title, state, the buttons */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <Link href="/admin/news" className="inline-flex items-center gap-1.5 text-[14px] text-muted transition hover:text-ink">
            <ArrowLeftIcon className="h-4 w-4" /> All posts
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-[1.7rem] leading-tight font-semibold tracking-tight sm:text-[2rem]">{post ? "Edit post" : "New post"}</h1>
            {post && (
              <span className={cn("rounded-full px-2.5 py-1 text-[12.5px] font-semibold", published ? "bg-[#e6f0ea] text-[#2f5d4b]" : "bg-paper text-muted")}>
                {published ? "Published" : "Draft"}
              </span>
            )}
            {dirty && <span className="rounded-full bg-[#fdf3e3] px-2.5 py-1 text-[12.5px] font-semibold text-[#7a4a10]">Unsaved changes</span>}
          </div>
        </div>
        {/* On a phone the same buttons stay pinned to the bottom of the screen (below). */}
        <div className="hidden flex-wrap items-center gap-2 sm:flex">{actions}</div>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-end gap-2 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur-md sm:hidden">{actions}</div>

      <div aria-live="polite">
        {message && (
          <p className={cn("flex items-start gap-2 rounded-2xl px-4 py-3 text-[14px]", messageIsError ? "bg-[#fbeceb] text-[#8c1d18]" : "bg-[#e6f0ea] text-[#24493a]")}>
            {!messageIsError && <CheckIcon className="mt-0.5 h-4 w-4 flex-none" />}
            {message}
          </p>
        )}
        {!databaseReady && (
          <p className="mt-2 rounded-2xl bg-[#fdf3e3] px-4 py-3 text-[14px] text-[#7a4a10]">
            No database is connected here, so saving is off. These are the built-in posts. (On futels.com it works.)
          </p>
        )}
      </div>

      {/* No <form>: every field is in state, and the buttons above send it (so Enter never saves by surprise). */}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-6">
        {/* the words, in English and Bangla */}
        <section className={card} aria-label="Post text">
          <div role="tablist" aria-label="Language" className="mb-5 inline-flex rounded-full bg-paper p-1">
            {(["en", "bn"] as Lang[]).map((l) => (
              <button
                key={l}
                type="button"
                role="tab"
                aria-selected={lang === l}
                onClick={() => setLang(l)}
                className={cn(
                  "relative inline-flex h-9 items-center gap-2 rounded-full px-4 text-[14px] font-semibold transition",
                  lang === l ? "bg-white text-ink shadow-[0_1px_2px_rgba(0,0,0,0.08)]" : "text-muted hover:text-ink",
                )}
              >
                {l === "en" ? "English" : "বাংলা"}
                {l === "bn" && <span className="text-[12px] font-medium text-muted">{bnFilled}/3</span>}
                {langHasError(l) && <span className="h-2 w-2 rounded-full bg-[#b3261e]" aria-label="has a problem" />}
              </button>
            ))}
          </div>

          {(["en", "bn"] as Lang[]).map((l) => (
            <div key={l} role="tabpanel" hidden={lang !== l} lang={l} className="flex flex-col gap-5">
              {l === "bn" && (
                <p className="rounded-2xl bg-paper px-4 py-3 text-[13.5px] text-muted">
                  The Bangla site (futels.com/news) shows these. Anything left empty shows the English text instead.
                </p>
              )}
              <Field label="Title" htmlFor={`title_${l}`} error={errors[`title_${l}`]} count={[fields[`title_${l}`].length, LIMITS.title]}>
                <input {...props(`title_${l}`)} className={input} placeholder={l === "en" ? "Futels AI opens in early access" : "Futels AI এখন সবার জন্য খোলা"} />
              </Field>
              <Field label="Summary" htmlFor={`summary_${l}`} error={errors[`summary_${l}`]} count={[fields[`summary_${l}`].length, LIMITS.summary]} hint="One or two sentences. Shown in the list, in search results and in the email.">
                <textarea {...props(`summary_${l}`)} rows={3} className={`${area} min-h-[88px]`} />
              </Field>
              <Field label="Post" htmlFor={`body_${l}`} error={errors[`body_${l}`]} hint="Leave an empty line between paragraphs.">
                <textarea {...props(`body_${l}`)} rows={10} className={`${area} min-h-[240px]`} />
              </Field>
            </div>
          ))}
        </section>

        {post && databaseReady && (
          <>
            {email && <NewsEmailPanel id={post.id} published={published} dirty={dirty} {...email} />}
            <section className={card} aria-label="Delete">
              <h2 className="mb-1 text-[15px] font-semibold">Delete</h2>
              <p className="mb-3 text-[13px] text-muted">Removes the post and its picture for good. To hide it for now, unpublish it instead.</p>
              <DeleteNewsButton id={post.id} title={post.title.en} />
            </section>
          </>
        )}
        </div>

        <div className="flex flex-col gap-6">
          {/* details */}
          <section className={card} aria-label="Details">
            <h2 className="mb-4 text-[15px] font-semibold">Details</h2>
            <div className="flex flex-col gap-4">
              <Field label="Topic" htmlFor="topic" error={errors.topic}>
                <select {...props("topic")} className={input}>
                  {NEWS_TOPICS.map((topic) => (
                    <option key={topic} value={topic}>{topic}</option>
                  ))}
                </select>
              </Field>
              <Field label="Date" htmlFor="date" error={errors.date} hint="Shown on the post. The list is newest first.">
                <input {...props("date")} type="date" className={input} />
              </Field>
              <Field
                label="Web address"
                htmlFor="slug"
                error={errors.slug}
                hint={slugLocked ? <span className="inline-flex items-center gap-1"><LockIcon className="h-3.5 w-3.5" /> Fixed once published, so shared links keep working.</span> : "Made from the English title. Small letters, numbers and dashes."}
              >
                <div className={cn("flex items-center rounded-xl border border-line bg-white transition focus-within:border-ink focus-within:ring-2 focus-within:ring-ink/10", errors.slug && "border-[#b3261e]", slugLocked && "bg-paper")}>
                  <span className="pl-3.5 text-[14px] whitespace-nowrap text-muted">/news/</span>
                  <input
                    {...props("slug")}
                    onChange={(event) => {
                      setSlugTouched(true);
                      set("slug")(event);
                    }}
                    readOnly={slugLocked}
                    spellCheck={false}
                    autoCapitalize="none"
                    className="h-11 min-w-0 flex-1 rounded-xl bg-transparent pr-3.5 text-[15px] text-ink outline-none read-only:text-muted"
                  />
                </div>
              </Field>
            </div>
          </section>

          {/* picture */}
          <section className={card} aria-label="Picture">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-[15px] font-semibold">Picture <span className="font-normal text-muted">(optional)</span></h2>
              {fields.image_src && (
                <button type="button" onClick={removeImage} className="text-[13.5px] font-semibold text-[#b3261e] hover:underline">Remove</button>
              )}
            </div>
            {fields.image_src ? (
              <div className="flex flex-col gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element -- the uploaded picture, already sized */}
                <img src={fields.image_src} alt="" width={Number(fields.image_width) || undefined} height={Number(fields.image_height) || undefined} className="max-h-[240px] w-full rounded-2xl bg-paper object-cover" />
                <Field label="Describe it (English)" htmlFor="image_alt_en" error={errors.image_alt_en} hint="For people who can't see it, and shown under the picture.">
                  <input {...props("image_alt_en")} className={input} />
                </Field>
                <Field label="Describe it (বাংলা)" htmlFor="image_alt_bn" error={errors.image_alt_bn}>
                  <input {...props("image_alt_bn")} lang="bn" className={input} />
                </Field>
                {errors.image_src && <p className="text-[13px] text-[#b3261e]">{errors.image_src}</p>}
              </div>
            ) : (
              <label
                className={cn(
                  "flex cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-black/20 bg-paper px-4 py-8 text-center transition hover:border-ink",
                  (upload.busy || !databaseReady) && "pointer-events-none opacity-60",
                )}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  void chooseImage(event.dataTransfer.files[0]);
                }}
              >
                <span className="text-[14.5px] font-semibold">{upload.busy ? "Uploading…" : "Choose a picture"}</span>
                <span className="text-[13px] text-muted">or drop one here. JPG, PNG or WebP; it is resized for you.</span>
                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={upload.busy || !databaseReady} onChange={(event) => void chooseImage(event.target.files?.[0])} />
              </label>
            )}
            {upload.error && <p className="mt-3 text-[13px] text-[#b3261e]" role="alert">{upload.error}</p>}
          </section>

          {/* the button under the post */}
          <section className={card} aria-label="Button">
            <h2 className="mb-1 text-[15px] font-semibold">Button <span className="font-normal text-muted">(optional)</span></h2>
            <p className="mb-4 text-[13px] text-muted">A button under the post, like &ldquo;Try Futels AI&rdquo;.</p>
            <div className="flex flex-col gap-4">
              <Field label="Goes to" htmlFor="link_href" error={errors.link_href} hint="A page here (/futels-ai) or a full https:// address.">
                <input {...props("link_href")} className={input} placeholder="/futels-ai" spellCheck={false} autoCapitalize="none" />
              </Field>
              <Field label="Button text (English)" htmlFor="link_label_en" error={errors.link_label_en}>
                <input {...props("link_label_en")} className={input} placeholder="Try Futels AI" />
              </Field>
              <Field label="Button text (বাংলা)" htmlFor="link_label_bn" error={errors.link_label_bn}>
                <input {...props("link_label_bn")} lang="bn" className={input} placeholder="Futels AI ব্যবহার করুন" />
              </Field>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
