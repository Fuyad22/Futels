import { NextResponse } from "next/server";
import { confirmNewsSubscription } from "@/lib/news-subscribers";
import { siteUrl } from "@/lib/site-url";

// The link in the confirmation email. Sends the visitor on to a short result page.
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  let lang: "en" | "bn" | null = null;
  try {
    lang = await confirmNewsSubscription(token);
  } catch (error) {
    console.error("News confirmation failed", error);
  }
  const page = `${siteUrl()}${lang === "en" ? "/en" : ""}/news/subscribed`;
  return NextResponse.redirect(`${page}?status=${lang ? "confirmed" : "invalid"}`);
}
