// Emails one news post to everyone who confirmed the news email list.
// The admin dashboard (/admin/news) does this too, with a button; this script is the command-line way.
// Don't use both for the same post: only the dashboard remembers that a post has been sent.
//
//   node scripts/send-news.mjs <slug>            shows who would get it (sends nothing)
//   node scripts/send-news.mjs <slug> --send     sends it
//
// Needs MONGODB_URI (and, to send, RESEND_API_KEY and EMAIL_FROM). They are read from the environment
// or from .env.production.local / .env.local / .env, e.g. after
// `npx vercel env pull .env.production.local --environment production`.
// EMAIL_FROM must be on a domain verified in Resend. Each email carries its own unsubscribe link.
import { existsSync } from "node:fs";
import { MongoClient } from "mongodb";
import { Resend } from "resend";

// Settings come from the environment, or from the first of these files that exists.
for (const file of [".env.production.local", ".env.local", ".env"]) {
  if (existsSync(file)) {
    process.loadEnvFile(file);
    console.log(`Settings read from ${file}`);
    break;
  }
}

const SITE = "https://www.futels.com";
const [slug, flag] = process.argv.slice(2);
const send = flag === "--send";
if (!slug) {
  console.error("Usage: node scripts/send-news.mjs <slug> [--send]");
  process.exit(1);
}

// The post comes from the live site's news page data, so what is emailed is what is published.
const html = await (await fetch(`${SITE}/news/${slug}`)).text();
const title = html.match(/<h1[^>]*>([^<]*)<\/h1>/)?.[1]?.replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&rsquo;/g, "’");
const summary = html.match(/<meta name="description" content="([^"]*)"/)?.[1]?.replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'");
if (!title || !summary) {
  console.error(`Could not read ${SITE}/news/${slug}. Is the post published and the slug right?`);
  process.exit(1);
}

const missing = ["MONGODB_URI", ...(send ? ["RESEND_API_KEY", "EMAIL_FROM"] : [])].filter((name) => !process.env[name]);
if (missing.length) {
  console.error(`Missing ${missing.join(", ")}.`);
  console.error("Save your live settings to a file first (nothing is printed), then run this again:");
  console.error("  npx vercel env pull .env.production.local --environment production");
  console.error("If RESEND_API_KEY or EMAIL_FROM are still missing there, add them in Vercel first.");
  process.exit(1);
}

const client = await new MongoClient(process.env.MONGODB_URI).connect();
const people = await client
  .db(process.env.MONGODB_DB || "futels")
  .collection("news_subscribers")
  .find({ status: "confirmed" })
  .toArray();
console.log(`"${title}" → ${people.length} confirmed subscriber(s)${send ? "" : " (dry run: nothing sent; add --send to send)"}`);

const esc = (v) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
if (send) {
  const resend = new Resend(process.env.RESEND_API_KEY);
  const from = process.env.EMAIL_FROM;
  if (!from) throw new Error("EMAIL_FROM is not set.");
  let ok = 0;
  for (const p of people) {
    const bn = p.lang === "bn";
    const post = `${SITE}${bn ? "" : "/en"}/news/${slug}`;
    const unsub = `${SITE}/api/news/unsubscribe?token=${p.unsubscribeToken}`;
    const read = bn ? "পুরো পোস্ট পড়ুন" : "Read the post";
    const off = bn ? "আর ইমেইল না চাইলে আনসাবস্ক্রাইব করুন" : "Unsubscribe";
    const { error } = await resend.emails.send({
      from,
      to: p.email,
      subject: title,
      html: `<div style="font-family:system-ui,sans-serif;font-size:16px;line-height:1.6;color:#121212;max-width:520px">
<h1 style="font-size:22px;margin:0 0 12px">${esc(title)}</h1><p>${esc(summary)}</p>
<p><a href="${post}" style="display:inline-block;padding:12px 22px;border-radius:999px;background:#121212;color:#fff;text-decoration:none;font-weight:600">${read}</a></p>
<p style="color:#6b6a70;font-size:13px">Futels Technology · <a href="${unsub}" style="color:#6b6a70">${off}</a></p></div>`,
      text: `${title}\n\n${summary}\n\n${post}\n\n${off}: ${unsub}`,
      headers: { "List-Unsubscribe": `<${unsub}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
    });
    if (error) console.error(`Failed for ${p.email}:`, error.message);
    else ok++;
  }
  console.log(`Sent ${ok} of ${people.length}.`);
}
await client.close();
