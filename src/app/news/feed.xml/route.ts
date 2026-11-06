// RSS feed of Futels news at /news/feed.xml, for feed readers (Feedly, Inoreader…) and search engines.
// Built from the same list as /news, so a new post appears here on the next deploy.
import { FOUNDER } from "@/lib/founder";
import { NEWS } from "@/lib/news";
import { siteUrl } from "@/lib/site-url";

const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const rfc822 = (date: string) => new Date(`${date}T00:00:00Z`).toUTCString();

export function GET() {
  const url = siteUrl();
  const items = NEWS.map((post) => {
    const link = `${url}/news/${post.slug}`;
    const html = post.body.map((p) => `<p>${escape(p)}</p>`).join("");
    return `    <item>
      <title>${escape(post.title)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <pubDate>${rfc822(post.date)}</pubDate>
      <category>${escape(post.topic)}</category>
      <dc:creator>${escape(FOUNDER.name)}</dc:creator>
      <description>${escape(post.summary)}</description>
      <content:encoded>${escape(html)}</content:encoded>
    </item>`;
  }).join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>Futels News</title>
    <link>${url}/news</link>
    <atom:link href="${url}/news/feed.xml" rel="self" type="application/rss+xml" />
    <description>Launches, updates and plans from Futels Technology.</description>
    <language>en</language>
    <image>
      <url>${url}/icons/futels-512.png</url>
      <title>Futels News</title>
      <link>${url}/news</link>
    </image>
    <lastBuildDate>${rfc822(NEWS[0].date)}</lastBuildDate>
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      // Cached at Vercel's edge for an hour; the posts only change on a deploy.
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
