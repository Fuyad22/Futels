import { notFound } from "next/navigation";
import { NewsPostPage } from "@/components/pages/news";
import { requireAdmin } from "@/lib/admin";
import { isDatabaseConfigured } from "@/lib/mongodb";
import { localizeNews } from "@/lib/news";
import { newsById } from "@/lib/news-store";
import { PRIVATE_PAGE } from "@/lib/seo";

export const metadata = { title: "Preview · News admin", robots: PRIVATE_PAGE };

/** A post as the site would show it (drafts too), for admins only. ?lang=en for the English page. */
export default async function PreviewNewsPage({ params, searchParams }: PageProps<"/admin/news/[id]/preview">) {
  await requireAdmin();
  if (!isDatabaseConfigured()) notFound();
  const { id } = await params;
  const lang = (await searchParams).lang === "en" ? "en" : "bn";
  const post = await newsById(id);
  if (!post) notFound();
  return (
    <>
      <div className="sticky top-0 z-50 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-ink px-4 py-2.5 text-center text-[13.5px] text-white">
        <span>
          <strong>Preview</strong> · {post.status === "published" ? "this post is live" : "this draft isn't on the site yet"} · the last saved version
        </span>
        <a className="font-semibold underline underline-offset-4" href={`/admin/news/${post.id}/preview?lang=${lang === "en" ? "bn" : "en"}`}>
          {lang === "en" ? "Show in Bangla" : "Show in English"}
        </a>
        <a className="font-semibold underline underline-offset-4" href={`/admin/news/${post.id}`}>Back to editing</a>
      </div>
      <NewsPostPage post={localizeNews(post, lang)} lang={lang} />
    </>
  );
}
