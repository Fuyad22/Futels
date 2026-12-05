import Link from "next/link";
import { AppHeader } from "@/components/app-header";
import { ArrowRightIcon, CheckIcon, PlusIcon } from "@/components/icons";
import { requireAdmin } from "@/lib/admin";
import { cn } from "@/lib/cn";
import { isDatabaseConfigured } from "@/lib/mongodb";
import { formatDhakaTime, formatNewsDate, type NewsPost } from "@/lib/news";
import { allNews, builtInNews } from "@/lib/news-store";
import { PRIVATE_PAGE } from "@/lib/seo";

export const metadata = { title: "News admin", robots: PRIVATE_PAGE };

const TOPIC_ICON: Record<string, string> = {
  "Futels AI": "/icons/products/futels-ai.svg",
  "Futels Education": "/icons/products/futels-education.svg",
  "Futels Agriculture": "/icons/products/futels-agriculture.svg",
  "Futels Climate": "/icons/products/futels-climate.svg",
  "Futels Shield": "/icons/products/futels-shield.svg",
  "Futels Security": "/icons/products/futels-security.svg",
  "Futels Finance": "/icons/products/futels-finance.svg",
};

const card = "rounded-[26px] bg-surface shadow-[0_1px_2px_rgba(20,20,30,0.04),0_18px_40px_-28px_rgba(20,20,30,0.28)]";

function Row({ post, editable }: { post: NewsPost; editable: boolean }) {
  const published = post.status === "published";
  const missingBangla = !post.title.bn.trim() || !post.summary.bn.trim() || post.body.bn.length === 0;
  const content = (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- a small thumbnail */}
      <img
        src={post.image?.src ?? TOPIC_ICON[post.topic] ?? "/icons/futels-192.png"}
        alt=""
        width={56}
        height={56}
        loading="lazy"
        className={cn("h-12 w-12 flex-none rounded-[14px] bg-paper sm:h-14 sm:w-14", post.image ? "object-cover" : "shadow-[0_0_0_1px_rgba(0,0,0,0.05)]")}
      />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-muted">
          <time dateTime={post.date}>{formatNewsDate(post.date)}</time>
          <span aria-hidden="true">·</span>
          <span>{post.topic}</span>
        </span>
        <span className="text-[16px] leading-snug font-semibold text-ink">{post.title.en || "Untitled"}</span>
        {post.title.bn && <span lang="bn" className="truncate text-[14px] text-muted">{post.title.bn}</span>}
        <span className="mt-1 flex flex-wrap items-center gap-1.5">
          <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-semibold", published ? "bg-[#e6f0ea] text-[#2f5d4b]" : "bg-paper text-muted")}>
            {published ? "Published" : "Draft"}
          </span>
          {post.emailed && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#e8eef8] px-2.5 py-0.5 text-[12px] font-semibold text-[#2b4a7a]">
              <CheckIcon className="h-3 w-3" /> Emailed to {post.emailed.sent}
            </span>
          )}
          {missingBangla && <span className="rounded-full bg-[#fdf3e3] px-2.5 py-0.5 text-[12px] font-semibold text-[#7a4a10]">Bangla missing</span>}
          <span className="text-[12px] text-muted">Saved {formatDhakaTime(post.updatedAt)}</span>
        </span>
      </span>
      {editable && <ArrowRightIcon className="mt-1 h-4 w-4 flex-none text-muted transition-transform group-hover:translate-x-0.5" />}
    </>
  );
  return (
    <li>
      {editable ? (
        <Link href={`/admin/news/${post.id}`} className="group flex items-start gap-4 px-5 py-4 transition hover:bg-black/[0.02] sm:px-6">
          {content}
        </Link>
      ) : (
        <div className="flex items-start gap-4 px-5 py-4 sm:px-6">{content}</div>
      )}
    </li>
  );
}

export default async function AdminNewsPage({ searchParams }: PageProps<"/admin/news">) {
  const user = await requireAdmin();
  const { deleted } = await searchParams;
  const databaseReady = isDatabaseConfigured();
  const posts = databaseReady ? await allNews() : builtInNews();
  const published = posts.filter((post) => post.status === "published").length;
  const drafts = posts.length - published;

  return (
    <div className="min-h-screen">
      <AppHeader user={user} current="admin" />
      <main className="mx-auto flex max-w-[1120px] flex-col gap-6 px-5 py-8 sm:px-10 sm:py-12">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-[1.9rem] leading-tight font-semibold tracking-tight sm:text-[2.3rem]">News</h1>
            <p className="mt-1 text-[15px] text-muted">
              {published} published{drafts ? ` · ${drafts} ${drafts === 1 ? "draft" : "drafts"}` : ""} · shown at{" "}
              <a href="/news" target="_blank" rel="noopener" className="font-semibold text-ink underline-offset-4 hover:underline">futels.com/news</a>
            </p>
          </div>
          {databaseReady && (
            <Link href="/admin/news/new" className="inline-flex h-11 items-center gap-2 self-start rounded-full bg-ink px-5 text-[14.5px] font-semibold text-white transition hover:opacity-90 sm:self-auto">
              <PlusIcon className="h-4 w-4" /> New post
            </Link>
          )}
        </div>

        {deleted && <p className="rounded-2xl bg-[#e6f0ea] px-4 py-3 text-[14px] text-[#24493a]" role="status">The post was deleted.</p>}
        {!databaseReady && (
          <p className="rounded-2xl bg-[#fdf3e3] px-4 py-3 text-[14px] text-[#7a4a10]">
            No database is connected here, so these are the built-in posts and they can&rsquo;t be changed. (On futels.com you can write and edit posts.)
          </p>
        )}

        {posts.length === 0 ? (
          <div className={`${card} flex flex-col items-center gap-3 px-6 py-14 text-center`}>
            <p className="text-[17px] font-semibold">No posts yet</p>
            <p className="max-w-sm text-[14.5px] text-muted">Write the first one. It stays a draft until you publish it.</p>
            <Link href="/admin/news/new" className="mt-2 inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-[14.5px] font-semibold text-white transition hover:opacity-90">
              <PlusIcon className="h-4 w-4" /> New post
            </Link>
          </div>
        ) : (
          <ul className={`${card} divide-y divide-line overflow-hidden`}>
            {posts.map((post) => (
              <Row key={post.id} post={post} editable={databaseReady} />
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
