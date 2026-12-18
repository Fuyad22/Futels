import { getRoute } from "@/lib/api/route";

// GET /api/v1/library/books?q=…&page=1&free=1&bangla=1: books from Open Library.
export const maxDuration = 30;
const route = getRoute("search_books");
export const { GET, OPTIONS } = route;
