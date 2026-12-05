import { AppHeader } from "@/components/app-header";
import { NewsEditor } from "@/components/admin/news-editor";
import { requireAdmin } from "@/lib/admin";
import { isDatabaseConfigured } from "@/lib/mongodb";
import { dhakaToday } from "@/lib/news";
import { PRIVATE_PAGE } from "@/lib/seo";

export const metadata = { title: "New post · News admin", robots: PRIVATE_PAGE };

export default async function NewNewsPage() {
  const user = await requireAdmin();
  return (
    <div className="min-h-screen">
      <AppHeader user={user} current="admin" />
      <main className="mx-auto max-w-[1120px] px-5 py-8 sm:px-10 sm:py-10">
        <NewsEditor post={null} today={dhakaToday()} databaseReady={isDatabaseConfigured()} />
      </main>
    </div>
  );
}
