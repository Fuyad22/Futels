// RSS feed of Futels news at /news/feed.xml, for feed readers (Feedly, Inoreader…) and search engines.
// Built from the same list as /news, so a new post appears here on the next deploy.
import { FOUNDER } from "@/lib/founder";
import { NEWS } from "@/lib/news";
import { siteUrl } from "@/lib/site-url";

const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const rfc822 = (date: string) => new Date(`${date}T00:00:00Z`).toUTCString();

// Someone who opens the feed link in a browser tab gets a short page explaining what it is,
// instead of raw XML. Browsers mark a page visit with Sec-Fetch-Dest: document; feed readers
// and search engines don't send it, so they still get the RSS.
function browserPage(url: string) {
  const feed = `${url}/news/feed.xml`;
  const posts = NEWS.slice(0, 5)
    .map((p) => `<li><a href="${url}/news/${p.slug}">${escape(p.title)}</a></li>`)
    .join("");
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>Futels News feed</title>
<style>
body{margin:0;background:#fafafa;color:#121212;font:17px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:640px;margin:0 auto;padding:56px 20px}
h1{font-size:32px;font-weight:600;letter-spacing:-.02em;margin:0 0 12px}
p{margin:0 0 16px;color:#3c3b40}.bn{color:#6b6a70;font-size:16px}
code{display:block;background:#fff;border:1px solid #e5e5e8;border-radius:12px;padding:14px 16px;font-size:15px;word-break:break-all;margin:0 0 20px}
.btns{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 36px}
.btn{display:inline-block;padding:11px 20px;border-radius:999px;background:#121212;color:#fff;text-decoration:none;font-weight:600;font-size:15px}
.btn.soft{background:#ececef;color:#121212}
h2{font-size:18px;margin:0 0 8px}ul{padding-left:20px;margin:0}li{margin:6px 0}a{color:#121212}
</style></head><body><main>
<h1>This is the Futels News feed</h1>
<p>This link is for feed reader apps, not for opening in the browser. Add it to a reader such as Feedly or Inoreader, and new Futels posts will show up there by themselves.</p>
<p class="bn">এই লিংকটি ফিড রিডার অ্যাপের জন্য। Feedly বা Inoreader-এ যোগ করুন, নতুন পোস্ট নিজে থেকেই আসবে।</p>
<code>${feed}</code>
<div class="btns"><a class="btn" href="https://feedly.com/i/subscription/feed/${encodeURIComponent(feed)}">Follow on Feedly</a><a class="btn soft" href="${url}/news">Read the news</a></div>
<h2>Latest posts</h2><ul>${posts}</ul>
</main></body></html>`;
}

export function GET(request: Request) {
  const url = siteUrl();
  if (request.headers.get("sec-fetch-dest") === "document") {
    return new Response(browserPage(url), {
      headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, no-store", Vary: "Sec-Fetch-Dest" },
    });
  }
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
      "Content-Type": "application/xml; charset=utf-8",
      // Not cached at the edge: the same address answers browsers with a page and readers with RSS.
      "Cache-Control": "public, max-age=0, must-revalidate",
      Vary: "Sec-Fetch-Dest",
    },
  });
}
