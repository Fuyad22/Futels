import { NEWS_TOPICS, SLUG_PATTERN, slugify, toParagraphs, type NewsPost, type NewsTopic } from "./news";

// Reads and checks the admin dashboard's post form (components/admin/news-editor.tsx). Pure, so it is tested
// on its own (tests/news-form.test.ts); lib/news-admin-actions.ts saves what it returns.

export type NewsFields = Pick<NewsPost, "slug" | "date" | "topic" | "title" | "summary" | "body" | "link" | "image">;
export type FieldErrors = Partial<Record<string, string>>;
export type ParsedNews = { ok: true; value: NewsFields } | { ok: false; errors: FieldErrors };

export const LIMITS = { title: 160, summary: 400, body: 20000, label: 60, alt: 200, slug: 80 } as const;

const IMAGE_SRC = /^\/(?:news-images\/[a-f0-9]{24}|[A-Za-z0-9_-][A-Za-z0-9/_.-]*\.(?:jpe?g|png|webp))$/;

function isRealDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const d = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === date;
}

/** A path on this site ("/futels-ai") or a full https:// address. */
export function isAllowedLink(href: string): boolean {
  if (href.startsWith("/")) return !href.startsWith("//") && !href.startsWith("/\\") && !/\s/.test(href);
  try {
    const url = new URL(href);
    return url.protocol === "https:" && Boolean(url.hostname);
  } catch {
    return false;
  }
}

/**
 * @param get the form's text fields
 * @param publishing a post that is (or is about to be) public needs its English summary and text too; a draft only
 *   needs a title
 */
export function parseNewsForm(get: (name: string) => string, publishing: boolean): ParsedNews {
  const text = (name: string) => get(name).trim();
  const errors: FieldErrors = {};
  const tooLong = (name: string, value: string, max: number) => {
    if (value.length > max) errors[name] = `Keep it under ${max} characters (now ${value.length}).`;
  };

  const titleEn = text("title_en");
  const titleBn = text("title_bn");
  const summaryEn = text("summary_en");
  const summaryBn = text("summary_bn");
  const bodyEn = get("body_en");
  const bodyBn = get("body_bn");

  if (!titleEn) errors.title_en = "Add an English title.";
  tooLong("title_en", titleEn, LIMITS.title);
  tooLong("title_bn", titleBn, LIMITS.title);
  tooLong("summary_en", summaryEn, LIMITS.summary);
  tooLong("summary_bn", summaryBn, LIMITS.summary);
  tooLong("body_en", bodyEn, LIMITS.body);
  tooLong("body_bn", bodyBn, LIMITS.body);
  if (publishing && !summaryEn) errors.summary_en = "Add a short English summary before publishing.";
  if (publishing && toParagraphs(bodyEn).length === 0) errors.body_en = "Write the English post before publishing.";

  const topic = text("topic") as NewsTopic;
  if (!NEWS_TOPICS.includes(topic)) errors.topic = "Choose a topic.";

  const date = text("date");
  if (!isRealDate(date)) errors.date = "Choose a date.";

  const slug = text("slug") || slugify(titleEn);
  if (!slug) errors.slug = "Add a web address in English letters, like futels-ai-update.";
  else if (slug.length > LIMITS.slug || !SLUG_PATTERN.test(slug)) {
    errors.slug = "Use small English letters, numbers and dashes only, like futels-ai-update.";
  }

  // The button under the post (optional).
  const href = text("link_href");
  const labelEn = text("link_label_en");
  const labelBn = text("link_label_bn");
  if (href && !isAllowedLink(href)) errors.link_href = "Use a page on this site (/futels-ai) or a full https:// address.";
  if (href && !labelEn) errors.link_label_en = "Add the button's English text.";
  if (!href && (labelEn || labelBn)) errors.link_href = "Add where the button goes, or clear its text.";
  tooLong("link_label_en", labelEn, LIMITS.label);
  tooLong("link_label_bn", labelBn, LIMITS.label);

  // The picture (optional; uploaded separately, the form carries its address and size).
  const src = text("image_src");
  const altEn = text("image_alt_en");
  const altBn = text("image_alt_bn");
  const width = Number(text("image_width"));
  const height = Number(text("image_height"));
  if (src) {
    const sizeOk = [width, height].every((n) => Number.isInteger(n) && n > 0 && n <= 6000);
    if (!IMAGE_SRC.test(src) || !sizeOk) errors.image_src = "This picture can't be used. Upload it again.";
    if (!altEn) errors.image_alt_en = "Describe the picture in English (for people who can't see it).";
    tooLong("image_alt_en", altEn, LIMITS.alt);
    tooLong("image_alt_bn", altBn, LIMITS.alt);
  }

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    value: {
      slug,
      date,
      topic,
      title: { en: titleEn, bn: titleBn },
      summary: { en: summaryEn, bn: summaryBn },
      body: { en: toParagraphs(bodyEn), bn: toParagraphs(bodyBn) },
      ...(href ? { link: { href, label: { en: labelEn, bn: labelBn } } } : {}),
      ...(src ? { image: { src, width, height, alt: { en: altEn, bn: altBn } } } : {}),
    },
  };
}

/** What kind of picture these bytes are (by their first bytes, not the name the browser gave). */
export function imageType(bytes: Uint8Array): "image/jpeg" | "image/png" | "image/webp" | null {
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to));
  if (bytes.length > 12 && ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  return null;
}
