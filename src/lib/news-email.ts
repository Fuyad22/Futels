import { escapeHtml } from "./email";
import { localizeNews, type NewsPost } from "./news";

// The email a news post becomes when it is sent to the news list from the admin dashboard. Each person gets it in
// the language they signed up in, with their own unsubscribe link (also as a one-click List-Unsubscribe header).

const SITE = "https://www.futels.com";

export type NewsEmail = { subject: string; html: string; text: string; headers: Record<string, string> };

export function newsEmail(post: NewsPost, lang: "en" | "bn", unsubscribeToken: string): NewsEmail {
  const view = localizeNews(post, lang);
  const bn = lang === "bn";
  const url = `${SITE}${bn ? "" : "/en"}/news/${post.slug}`;
  const unsubscribe = `${SITE}/api/news/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`;
  const read = bn ? "পুরো পোস্ট পড়ুন" : "Read the post";
  const off = bn ? "আর ইমেইল না চাইলে আনসাবস্ক্রাইব করুন" : "Unsubscribe";
  const html = `<div style="font-family:system-ui,sans-serif;font-size:16px;line-height:1.6;color:#121212;max-width:520px">
<h1 style="font-size:22px;margin:0 0 12px">${escapeHtml(view.title)}</h1><p>${escapeHtml(view.summary)}</p>
<p><a href="${url}" style="display:inline-block;padding:12px 22px;border-radius:999px;background:#121212;color:#fff;text-decoration:none;font-weight:600">${read}</a></p>
<p style="color:#6b6a70;font-size:13px">Futels Technology · <a href="${unsubscribe}" style="color:#6b6a70">${off}</a></p></div>`;
  return {
    subject: view.title,
    html,
    text: `${view.title}\n\n${view.summary}\n\n${url}\n\n${off}: ${unsubscribe}`,
    headers: { "List-Unsubscribe": `<${unsubscribe}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
  };
}
