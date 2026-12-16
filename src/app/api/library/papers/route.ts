import type { NextRequest } from "next/server";
import { answer, bad, readQuery } from "@/lib/library/query";
import { searchPapers, type PaperKind } from "@/lib/library/sources";

// Futels Library: papers, theses and reports with a free legal copy, from OpenAlex.
// ?q=…&page=1&kind=all|thesis|article|book|report&bd=1 (with an author in Bangladesh)
const KINDS: PaperKind[] = ["all", "thesis", "article", "book", "report"];

export async function GET(request: NextRequest) {
  const query = readQuery(request);
  if (!("q" in query)) return query;
  const p = request.nextUrl.searchParams;
  const kind = (p.get("kind") ?? "all") as PaperKind;
  if (!KINDS.includes(kind)) return bad("Bad kind");
  return answer(() => searchPapers(query.q, query.page, kind, p.get("bd") === "1"));
}
