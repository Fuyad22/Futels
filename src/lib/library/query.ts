import { NextResponse, type NextRequest } from "next/server";
import { SourceError } from "./sources";

// The search addresses take a few parameters (q, page, …). Each distinct search is kept by Vercel's CDN for a day,
// so a popular search reaches the open catalogues once, not once per reader.

export const DAY = "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400";
const noStore = { "Cache-Control": "no-store" };

export function bad(message: string) {
  return NextResponse.json({ error: message }, { status: 400, headers: noStore });
}

/** The search words (1-120 characters) and page (1-50), or an error answer. */
export function readQuery(request: NextRequest): { q: string; page: number } | NextResponse {
  const p = request.nextUrl.searchParams;
  const q = (p.get("q") ?? "").replace(/\s+/g, " ").trim();
  const page = Number(p.get("page") ?? "1");
  if (!q || q.length > 120) return bad("Search for 1 to 120 characters");
  if (!Number.isInteger(page) || page < 1 || page > 50) return bad("Bad page");
  return { q, page };
}

export async function answer(work: () => Promise<unknown>) {
  try {
    return NextResponse.json(await work(), { headers: { "Cache-Control": DAY } });
  } catch (error) {
    // A source that is down or slow: never cached, so the next reader tries again.
    const message = error instanceof SourceError ? error.message : "The catalogue didn't answer";
    return NextResponse.json({ error: message }, { status: 502, headers: noStore });
  }
}
