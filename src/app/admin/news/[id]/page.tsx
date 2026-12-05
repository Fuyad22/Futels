import { notFound } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { NewsEditor } from "@/components/admin/news-editor";
import { requireAdmin } from "@/lib/admin";
import { isDatabaseConfigured } from "@/lib/mongodb";
import { dhakaToday, formatDhakaTime } from "@/lib/news";
import { newsById } from "@/lib/news-store";
import { confirmedNewsSubscribers } from "@/lib/news-subscribers";
import { PRIVATE_PAGE } from "@/lib/seo";

export const metadata = { title: "Edit post · News admin", robots: PRIVATE_PAGE };
// Sending a post to the news list happens in this page's action and can take a little while.
export const maxDuration = 60;

const NOTICES: Record<string, string> = {
  draft: "Draft saved. It isn't on the site until you publish it.",
  published: "Published. It's live on the site now.",
};

export default async function EditNewsPage({ params, searchParams }: PageProps<"/admin/news/[id]">) {
  const user = await requireAdmin();
  if (!isDatabaseConfigured()) notFound();
  const { id } = await params;
  const { created } = await searchParams;
  const post = await newsById(id);
  if (!post) notFound();

  // Who would get the email (only worth asking while it can still be sent).
  let subscribers: { total: number; bn: number; en: number } | null = null;
  if (post.status === "published" && !post.emailed) {
    const people = await confirmedNewsSubscribers().catch(() => []);
    const bn = people.filter((person) => person.lang === "bn").length;
    subscribers = { total: people.length, bn, en: people.length - bn };
  }

  return (
    <div className="min-h-screen">
      <AppHeader user={user} current="admin" />
      <main className="mx-auto max-w-[1120px] px-5 py-8 sm:px-10 sm:py-10">
        <NewsEditor
          // A different post (or a fresh copy after saving elsewhere) starts the editor over.
          key={post.id}
          post={post}
          today={dhakaToday()}
          databaseReady
          notice={typeof created === "string" ? NOTICES[created] : undefined}
          email={{
            emailed: post.emailed ? { ...post.emailed, when: formatDhakaTime(post.emailed.at) } : undefined,
            subscribers,
            emailReady: Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM),
          }}
        />
        <p className="mt-8 text-center text-[13px] text-muted">
          Last saved {formatDhakaTime(post.updatedAt)}
          {post.publishedAt ? ` · first published ${formatDhakaTime(post.publishedAt)}` : ""}
        </p>
      </main>
    </div>
  );
}
