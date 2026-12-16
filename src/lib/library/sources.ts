import "server-only";
import type { BanglaPage, BanglaWork, Book, Found, Paper } from "./types";

// Futels Library's sources. Futels keeps no books: it searches these open catalogues and opens their own free copies.
//  - Open Library (openlibrary.org, Internet Archive): any book; "public" ones are free to read in the Archive's reader.
//  - Bangla Wikisource (bn.wikisource.org): Bangla books in the public domain, typed out by volunteers (CC BY-SA).
//  - OpenAlex (openalex.org): research papers, theses and reports; only ones with a free legal copy are shown.
// Each asks for a User-Agent that names the app. OpenAlex gives a free daily budget per key (OPENALEX_KEY);
// without one, everyone on the server's network shares a much smaller one.

const UA = "FutelsLibrary/1.0 (+https://www.futels.com/futels-library)";
const TIMEOUT_MS = 9000;

export class SourceError extends Error {}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" }, signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store" });
  if (!res.ok) throw new SourceError(`${new URL(url).host} answered ${res.status}`);
  return (await res.json()) as T;
}

export const PAGE_SIZE = 20;

// ---------------------------------------------------------------- books (Open Library)

type OlDoc = {
  key: string; title: string; author_name?: string[]; first_publish_year?: number; cover_i?: number;
  ebook_access?: string; ia?: string[]; language?: string[];
};

export async function searchBooks(q: string, page: number, freeOnly: boolean, bangla: boolean): Promise<Found<Book>> {
  const params = new URLSearchParams({
    q: bangla ? `${q} language:ben` : q,
    page: String(page),
    limit: String(PAGE_SIZE),
    fields: "key,title,author_name,first_publish_year,cover_i,ebook_access,ia,language",
  });
  if (freeOnly) params.set("ebook_access", "public");
  const data = await getJson<{ numFound: number; docs: OlDoc[] }>(`https://openlibrary.org/search.json?${params}`);
  return {
    total: data.numFound,
    items: data.docs.map((d) => {
      // "printdisabled" copies are only for readers with a print disability, so they count as no e-book here.
      const access = d.ebook_access === "public" ? "public" : d.ebook_access === "borrowable" ? "borrow" : "none";
      return {
        key: d.key,
        title: d.title,
        authors: (d.author_name ?? []).slice(0, 3),
        year: d.first_publish_year ?? null,
        cover: d.cover_i ?? null,
        access,
        // Open Library lists the best scan first.
        ia: access === "public" ? (d.ia?.[0] ?? null) : null,
        languages: (d.language ?? []).slice(0, 4),
      };
    }),
  };
}

// ---------------------------------------------------------------- Bangla books (Wikisource)

const WS = "https://bn.wikisource.org/w/api.php";

export async function searchBangla(q: string, page: number): Promise<Found<BanglaWork>> {
  const params = new URLSearchParams({
    action: "query", list: "search", srsearch: q, srnamespace: "0", srlimit: String(PAGE_SIZE),
    sroffset: String((page - 1) * PAGE_SIZE), srprop: "snippet", format: "json", formatversion: "2",
  });
  const data = await getJson<{ query: { searchinfo: { totalhits: number }; search: { title: string; snippet: string }[] } }>(`${WS}?${params}`);
  return {
    total: data.query.searchinfo.totalhits,
    items: data.query.search.map((s) => ({ title: s.title, snippet: decode(s.snippet.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim().slice(0, 220) })),
  };
}

export async function readBangla(title: string): Promise<BanglaPage | null> {
  const params = new URLSearchParams({ action: "parse", page: title, prop: "text", format: "json", formatversion: "2", redirects: "1", disableeditsection: "1" });
  const data = await getJson<{ parse?: { title: string; text: string }; error?: { code: string } }>(`${WS}?${params}`);
  if (!data.parse) return null;
  return { title: data.parse.title, ...pageText(data.parse.text, data.parse.title) };
}

/** Wikisource's page HTML as plain paragraphs (no HTML reaches the browser), and its chapters in book order. Exported for the tests. */
export function pageText(html: string, title: string): { blocks: string[]; chapters: string[] } {
  // Chapters: links to the work's own sub-pages, in the order they appear. A page without any (a list of an
  // author's works, or of works with the same name) offers the other works it links to instead.
  const chapters: string[] = [];
  const others: string[] = [];
  for (const [, href] of html.matchAll(/href="\/wiki\/([^"#?]+)"/g)) {
    let t: string;
    try { t = decodeURIComponent(href).replace(/_/g, " "); } catch { continue; }
    if (t.startsWith(`${title}/`)) { if (!chapters.includes(t)) chapters.push(t); }
    else if (!t.includes(":") && t !== title && !others.includes(t)) others.push(t);
  }
  let h = html.replace(/<(style|script)\b[\s\S]*?<\/\1>/gi, "");
  // The header, licence box, page numbers and other things Wikisource itself leaves out of its e-books.
  for (const marker of ["ws-noexport", "noprint", "pagenum", "mw-editsection", "reference", "wst-auxtoc", "licenseContainer", "headertemplate", "mw-references-wrap"]) h = removeElements(h, marker);
  h = h.replace(/<sup\b[\s\S]*?<\/sup>/gi, "");
  h = h.replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|h\d|li|tr|dd|dt|blockquote|center|table)>/gi, "\n\n");
  const text = decode(h.replace(/<[^>]+>/g, ""));
  const blocks = text.split(/\n\s*\n/).map((b) => b.split("\n").map((l) => l.replace(/[ \t ]+/g, " ").trim()).filter(Boolean).join("\n")).filter((b) => b.length > 0);
  return { blocks, chapters: chapters.length ? chapters : others.slice(0, 200) };
}

/** Removes every element whose class list contains `marker`, with everything inside it. */
function removeElements(html: string, marker: string): string {
  const open = new RegExp(`<([a-z][a-z0-9]*)\\b[^>]*class="[^"]*\\b${marker}\\b[^"]*"[^>]*>`, "i");
  for (let guard = 0; guard < 500; guard++) {
    const m = open.exec(html);
    if (!m) break;
    const tag = m[1].toLowerCase();
    const start = m.index;
    let end = start + m[0].length;
    if (!m[0].endsWith("/>") && !["br", "img", "hr", "input"].includes(tag)) {
      const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, "gi");
      re.lastIndex = end;
      let depth = 1;
      for (let t = re.exec(html); t; t = re.exec(html)) {
        if (t[0].endsWith("/>")) continue;
        depth += t[1] ? -1 : 1;
        if (depth === 0) { end = t.index + t[0].length; break; }
      }
      if (depth !== 0) end = html.length;
    }
    html = html.slice(0, start) + html.slice(end);
  }
  return html;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", hellip: "…" };
function decode(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, e: string) => {
    if (e[0] === "#") {
      const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : "";
    }
    return ENTITIES[e.toLowerCase()] ?? all;
  });
}

// ---------------------------------------------------------------- papers, theses, reports (OpenAlex)

export type PaperKind = "all" | "thesis" | "article" | "book" | "report";
const KIND_FILTER: Record<PaperKind, string> = {
  all: "",
  thesis: ",type:dissertation",
  article: ",type:article",
  book: ",type:book|book-chapter",
  report: ",type:report",
};

type OaWork = {
  id: string; display_name: string | null; publication_year: number | null; type: string;
  authorships: { author: { display_name: string } }[];
  best_oa_location: { pdf_url: string | null; landing_page_url: string | null; source: { display_name: string } | null } | null;
  primary_location: { source: { display_name: string } | null } | null;
};

export async function searchPapers(q: string, page: number, kind: PaperKind, bangladesh: boolean): Promise<Found<Paper>> {
  const params = new URLSearchParams({
    search: q,
    filter: `is_oa:true${KIND_FILTER[kind]}${bangladesh ? ",authorships.countries:BD" : ""}`,
    page: String(page),
    "per-page": String(PAGE_SIZE),
    select: "id,display_name,publication_year,type,authorships,best_oa_location,primary_location",
  });
  if (process.env.OPENALEX_KEY) params.set("api_key", process.env.OPENALEX_KEY);
  const data = await getJson<{ meta: { count: number }; results: OaWork[] }>(`https://api.openalex.org/works?${params}`);
  return {
    total: data.meta.count,
    items: data.results.filter((w) => w.display_name).map((w) => ({
      id: w.id.replace("https://openalex.org/", ""),
      title: decode(w.display_name!.replace(/<[^>]+>/g, "")),
      authors: w.authorships.slice(0, 3).map((a) => a.author.display_name),
      year: w.publication_year,
      type: w.type,
      where: w.best_oa_location?.source?.display_name ?? w.primary_location?.source?.display_name ?? null,
      pdf: safeUrl(w.best_oa_location?.pdf_url),
      url: safeUrl(w.best_oa_location?.landing_page_url),
    })),
  };
}

/** Only plain web links reach the page. */
export function safeUrl(u: string | null | undefined): string | null {
  if (!u) return null;
  try {
    const url = new URL(u);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}
