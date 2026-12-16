// The shapes the Futels Library page gets from /api/library/*. Shared by the server (lib/library/sources.ts)
// and the page in the browser (components/library.tsx).

/** A book from Open Library. */
export type Book = {
  /** Open Library work, "/works/OL308963W". */
  key: string;
  title: string;
  authors: string[];
  year: number | null;
  /** Open Library cover id (covers.openlibrary.org/b/id/<id>-M.jpg). */
  cover: number | null;
  /** "public": free to read now; "borrow": can be borrowed free with an Internet Archive account; "none": no e-book. */
  access: "public" | "borrow" | "none";
  /** The Internet Archive copy to open in the reader, when access is "public". */
  ia: string | null;
  languages: string[];
};

/** A Bangla work on Wikisource. */
export type BanglaWork = { title: string; snippet: string };

/** One page of a Bangla work: its text, and its chapters if it is a book's front page. */
export type BanglaPage = {
  title: string;
  /** Paragraphs; a line break inside one is kept (poems). */
  blocks: string[];
  chapters: string[];
};

/** A paper, thesis or report with a free legal copy, from OpenAlex. */
export type Paper = {
  id: string;
  title: string;
  authors: string[];
  year: number | null;
  /** "article", "dissertation", "book", "report", "preprint", … */
  type: string;
  /** Journal or repository. */
  where: string | null;
  /** The free PDF, when there is a direct link. */
  pdf: string | null;
  /** The page with the free copy. */
  url: string | null;
};

export type Found<T> = { total: number; items: T[] };
