import type { NextRequest } from "next/server";
import { answer, bad, readQuery } from "@/lib/library/query";
import { readBangla, searchBangla, SourceError } from "@/lib/library/sources";

const notFound = () => {
  throw new SourceError("No such page on Wikisource");
};

// Futels Library: Bangla books from Bangla Wikisource.
//  ?q=…&page=1     search
//  ?read=<title>   one page of a work, as plain paragraphs, with its chapters
export async function GET(request: NextRequest) {
  const read = request.nextUrl.searchParams.get("read");
  if (read !== null) {
    if (!read.trim() || read.length > 250) return bad("Bad title");
    return answer(async () => (await readBangla(read)) ?? notFound());
  }
  const query = readQuery(request);
  if (!("q" in query)) return query;
  return answer(() => searchBangla(query.q, query.page));
}
