import type { NextRequest } from "next/server";
import { answer, readQuery } from "@/lib/library/query";
import { searchBooks } from "@/lib/library/sources";

// Futels Library: books from Open Library. ?q=…&page=1&free=1 (only free to read)&bn=1 (only Bangla).
export async function GET(request: NextRequest) {
  const query = readQuery(request);
  if (!("q" in query)) return query;
  const p = request.nextUrl.searchParams;
  return answer(() => searchBooks(query.q, query.page, p.get("free") === "1", p.get("bn") === "1"));
}
