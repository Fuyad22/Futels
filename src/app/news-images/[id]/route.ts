import { isDatabaseConfigured } from "@/lib/mongodb";
import { newsImage } from "@/lib/news-store";

export const dynamic = "force-dynamic";

// Pictures uploaded for news posts in the admin dashboard (stored in the database, see lib/news-store.ts).
// A picture never changes (a new upload gets a new address), so browsers and Vercel's CDN keep it for a year.
export async function GET(_request: Request, ctx: RouteContext<"/news-images/[id]">) {
  const { id } = await ctx.params;
  if (!isDatabaseConfigured()) return new Response("Not found", { status: 404 });
  const image = await newsImage(id).catch(() => null);
  if (!image) return new Response("Not found", { status: 404, headers: { "Cache-Control": "public, max-age=60" } });
  return new Response(new Uint8Array(image.data.buffer), {
    headers: {
      "Content-Type": image.type,
      "Content-Length": String(image.size),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
