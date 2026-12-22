import "server-only";
import { unstable_cache } from "next/cache";
import { Binary, ObjectId, type Collection } from "mongodb";
import { translator } from "./i18n";
import { getDb, isDatabaseConfigured } from "./mongodb";
import { BUILT_IN_NEWS, sortNews, type Bilingual, type BuiltInNewsPost, type NewsPost } from "./news";

// Where the news lives: `news_posts` (one document per post, English and Bangla together) and `news_images`
// (pictures uploaded in the admin dashboard, served by app/news-images/[id]/route.ts).
//
// The public pages read the published posts through a cache tagged NEWS_TAG; every change made in the
// dashboard clears it (updateTag in lib/news-admin-actions.ts), so the site shows it on the next visit.
// Without a database (a local preview) the site shows the built-in posts from lib/news.ts.

export const NEWS_TAG = "news";

export type NewsDoc = Omit<NewsPost, "id"> & { _id: ObjectId };
export type NewsImageDoc = { _id: ObjectId; data: Binary; type: string; width: number; height: number; size: number; createdAt: Date };

/** A built-in post in the stored shape. Its Bangla comes from the site dictionary (empty where there is none). */
export function builtInToPost(post: BuiltInNewsPost): NewsPost {
  const bn = translator("bn");
  const both = (en: string): Bilingual => {
    const translated = bn(en);
    return { en, bn: translated === en ? "" : translated };
  };
  const bnBody = post.body.map((p) => bn(p));
  return {
    id: `built-in:${post.slug}`,
    slug: post.slug,
    date: post.date,
    topic: post.topic,
    title: both(post.title),
    summary: both(post.summary),
    body: { en: post.body, bn: bnBody.every((p, i) => p === post.body[i]) ? [] : bnBody },
    ...(post.link ? { link: { href: post.link.href, label: both(post.link.label) } } : {}),
    ...(post.image ? { image: { src: post.image.src, width: post.image.width, height: post.image.height, alt: both(post.image.alt) } } : {}),
    status: "published",
    publishedAt: `${post.date}T00:00:00.000Z`,
    updatedAt: `${post.date}T00:00:00.000Z`,
  };
}

export const builtInNews = (): NewsPost[] => sortNews(BUILT_IN_NEWS.map(builtInToPost));

// The built-in posts were copied into the database once, so correcting one in lib/news.ts doesn't reach the stored copy.
// A stored paragraph that is no longer right is read as what it says now, on the site and in the dashboard (saving the
// post there stores it). `now` is the English; its Bangla is in the dictionary. After adding one, raise the number in the
// cache key of loadPublished.
const CORRECTIONS = [
  {
    // 23 December 2026: chats don't only stay in the browser, they go to the company that runs the model to be answered.
    en: "Chats stay in your own browser. AI can make mistakes, so check important answers before you use them.",
    bn: "আপনার চ্যাট থাকে আপনার নিজের ব্রাউজারেই। AI ভুল করতে পারে, তাই জরুরি উত্তর ব্যবহারের আগে একবার মিলিয়ে নিন।",
    now: "Your chat history is saved only in your own browser. To be answered, what you type goes to the company that runs the AI model, such as Google, so leave out private details. AI can make mistakes, so check important answers before you use them.",
  },
];

/** A stored post's text, with the paragraphs in CORRECTIONS as they are now. */
export function correctedBody(body: NewsPost["body"]): NewsPost["body"] {
  const bn = translator("bn");
  return {
    en: body.en.map((p) => CORRECTIONS.find((c) => c.en === p)?.now ?? p),
    bn: body.bn.map((p) => {
      const correction = CORRECTIONS.find((c) => c.bn === p);
      return correction ? bn(correction.now) : p;
    }),
  };
}

const toPost = ({ _id, ...rest }: NewsDoc): NewsPost => ({ ...rest, body: correctedBody(rest.body), id: _id.toHexString() });

let ready: Promise<void> | null = null;

/** The posts collection, with its indexes, and the built-in posts copied in the first time. */
export async function newsPosts(): Promise<Collection<NewsDoc>> {
  const db = await getDb();
  const posts = db.collection<NewsDoc>("news_posts");
  ready ??= (async () => {
    await posts.createIndex({ slug: 1 }, { unique: true });
    await posts.createIndex({ status: 1, date: -1 });
    // Once only (a marker remembers it), so deleting every post in the dashboard doesn't bring them back.
    const meta = db.collection<{ _id: string; at: Date }>("site_meta");
    if (!(await meta.findOne({ _id: "news-seeded" }))) {
      for (const post of builtInNews()) {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars -- the id is the database's own
        const { id, ...doc } = post;
        await posts.updateOne({ slug: post.slug }, { $setOnInsert: doc }, { upsert: true });
      }
      await meta.updateOne({ _id: "news-seeded" }, { $setOnInsert: { at: new Date() } }, { upsert: true });
    }
  })().catch((error) => {
    ready = null;
    throw error;
  });
  await ready;
  return posts;
}

async function newsImages(): Promise<Collection<NewsImageDoc>> {
  return (await getDb()).collection<NewsImageDoc>("news_images");
}

const loadPublished = unstable_cache(
  async (): Promise<NewsPost[]> => {
    const docs = await (await newsPosts()).find({ status: "published" }).toArray();
    return sortNews(docs.map(toPost));
  },
  ["news-published-v2"],
  { tags: [NEWS_TAG] },
);

/** The published posts, newest first. */
export async function publishedNews(): Promise<NewsPost[]> {
  if (!isDatabaseConfigured()) return builtInNews();
  try {
    return await loadPublished();
  } catch (error) {
    // The database is down: the older posts are better than an error page.
    console.error("News: couldn't read the posts, showing the built-in ones", error);
    return builtInNews();
  }
}

export async function publishedNewsPost(slug: string): Promise<NewsPost | undefined> {
  return (await publishedNews()).find((post) => post.slug === slug);
}

// ---- the admin dashboard

const objectId = (id: string): ObjectId | null => (/^[a-f0-9]{24}$/.test(id) ? new ObjectId(id) : null);

/** Every post, drafts first, then newest first. */
export async function allNews(): Promise<NewsPost[]> {
  const docs = await (await newsPosts()).find({}).toArray();
  const posts = sortNews(docs.map(toPost));
  return [...posts.filter((p) => p.status === "draft"), ...posts.filter((p) => p.status !== "draft")];
}

export async function newsById(id: string): Promise<NewsPost | null> {
  const _id = objectId(id);
  if (!_id) return null;
  const doc = await (await newsPosts()).findOne({ _id });
  return doc ? toPost(doc) : null;
}

export async function insertNews(post: Omit<NewsPost, "id">): Promise<string> {
  const _id = new ObjectId();
  await (await newsPosts()).insertOne({ ...post, _id });
  return _id.toHexString();
}

export async function replaceNews(id: string, post: Omit<NewsPost, "id">): Promise<boolean> {
  const _id = objectId(id);
  if (!_id) return false;
  const result = await (await newsPosts()).replaceOne({ _id }, post);
  return result.matchedCount === 1;
}

export async function deleteNews(id: string): Promise<NewsPost | null> {
  const _id = objectId(id);
  if (!_id) return null;
  const doc = await (await newsPosts()).findOneAndDelete({ _id });
  return doc ? toPost(doc) : null;
}

/** Marks a published post as being emailed, unless it has been already. False if it was (or isn't published). */
export async function claimNewsEmail(id: string, total: number): Promise<boolean> {
  const _id = objectId(id);
  if (!_id) return false;
  const result = await (await newsPosts()).updateOne(
    { _id, status: "published", emailed: { $exists: false } },
    { $set: { emailed: { status: "sending", at: new Date().toISOString(), sent: 0, total } } },
  );
  return result.modifiedCount === 1;
}

export async function finishNewsEmail(id: string, sent: number, total: number): Promise<void> {
  const _id = objectId(id);
  if (!_id) return;
  await (await newsPosts()).updateOne(
    { _id },
    { $set: { emailed: { status: sent === total ? "sent" : "partial", at: new Date().toISOString(), sent, total } } },
  );
}

// ---- pictures

/** "/news-images/<id>" for a picture uploaded here; null for anything else (a file in /public). */
export function uploadedImageId(src: string | undefined): string | null {
  const match = /^\/news-images\/([a-f0-9]{24})$/.exec(src ?? "");
  return match ? match[1] : null;
}

export async function saveNewsImage(bytes: Uint8Array, type: string, width: number, height: number): Promise<string> {
  const _id = new ObjectId();
  await (await newsImages()).insertOne({ _id, data: new Binary(bytes), type, width, height, size: bytes.byteLength, createdAt: new Date() });
  return `/news-images/${_id.toHexString()}`;
}

export async function newsImage(id: string): Promise<NewsImageDoc | null> {
  const _id = objectId(id);
  if (!_id) return null;
  return (await newsImages()).findOne({ _id });
}

export async function deleteNewsImage(src: string | undefined): Promise<void> {
  const id = uploadedImageId(src);
  if (!id) return;
  await (await newsImages()).deleteOne({ _id: new ObjectId(id) });
}
