import { NextResponse } from "next/server";
import { unsubscribeNews } from "@/lib/news-subscribers";
import { siteUrl } from "@/lib/site-url";

async function unsubscribe(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  try {
    return await unsubscribeNews(token);
  } catch (error) {
    console.error("News unsubscribe failed", error);
    return null;
  }
}

// The unsubscribe link in every news email.
export async function GET(request: Request) {
  const lang = await unsubscribe(request);
  const page = `${siteUrl()}${lang === "en" ? "/en" : ""}/news/subscribed`;
  return NextResponse.redirect(`${page}?status=${lang ? "unsubscribed" : "invalid"}`);
}

// Mail apps' one-tap "Unsubscribe" button (List-Unsubscribe-Post) sends a POST to the same link.
export async function POST(request: Request) {
  const lang = await unsubscribe(request);
  return new NextResponse(null, { status: lang ? 200 : 400 });
}
