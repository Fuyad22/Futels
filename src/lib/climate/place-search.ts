// Finding a place by its name, the way people type it: "নিশানবাড়িয়া" finds নিশানবাড়ীয়া, "Nishan bari" finds
// Nishanbaria, and "নিশানবাড়িয়া, বরগুনা" the one in Barguna. No imports, so the Chrome extension can use it too
// (scripts/build-plugins.mjs).

/** A name with the spelling differences taken out: long and short vowels, ন/ণ, শ/ষ/স, র/ড়, double letters, spaces. */
export function foldName(name: string): string {
  return name
    .normalize("NFC") // writes ড়, ঢ় and য় as the letter and a dot (U+09BC)
    .toLowerCase()
    .replace(/ক্ষ্ম/g, "ক্ষ")
    .replace(/ঙ্গ|ং/g, "ঙ")
    .replace(/ী/g, "ি")
    .replace(/ূ/g, "ু")
    .replace(/ণ/g, "ন")
    .replace(/[শষ]/g, "স")
    .replace(/[\u09a1\u09a2]\u09bc/g, "র")
    .replace(/[\u09bc\u0981]/g, "") // the dot of য়, and চন্দ্রবিন্দু
    .replace(/ee/g, "i")
    .replace(/oo/g, "u")
    .replace(/ph/g, "f")
    .replace(/bh|v/g, "b")
    .replace(/sh/g, "s")
    .replace(/z/g, "j")
    .replace(/y/g, "i")
    .replace(/([a-z])\1+/g, "$1")
    .replace(/[^a-z0-9\u0980-\u09ff]/g, "");
}

/** A place's names, folded once: its own, its upazila's and its district's, each in Bangla and English. */
export type FoldedNames = { own: string[]; upazila: string[]; district: string[] };

/** How well names match a folded query: 0 a whole name, 1 the start of one, 2 somewhere in one, null not at all. */
export function rankOf(query: string, folded: string[]): number | null {
  if (folded.includes(query)) return 0;
  if (folded.some((name) => name.startsWith(query))) return 1;
  return folded.some((name) => name.includes(query)) ? 2 : null;
}

// Words people add that aren't part of any name.
const KIND_WORDS = new Set(["ইউনিয়ন", "উপজেলা", "জেলা", "থানা", "পৌরসভা", "union", "upazila", "upazilla", "thana", "district", "zila", "paurashava", "pourashava", "municipality"].map(foldName));

export type PlaceQuery = { whole: string; words: string[] };

/** What someone typed, ready for rankPlace. Null when there is nothing to look for. */
export function placeQuery(typed: string): PlaceQuery | null {
  const all = typed.split(/[\s,،।]+/).map(foldName).filter(Boolean);
  const words = all.filter((word) => !KIND_WORDS.has(word));
  return words.length ? { whole: words.join(""), words } : null;
}

/**
 * How well a place matches, the lowest best. "Savar" gives Savar itself, then the places in Savar upazila, and only
 * then names that merely contain it. Last come places with every word somewhere in their names, at least one in
 * their own ("Nishanbaria Barguna"). Null when it doesn't match.
 */
export function rankPlace(query: PlaceQuery, names: FoldedNames): number | null {
  const own = rankOf(query.whole, names.own);
  const upazila = rankOf(query.whole, names.upazila);
  if (own === 0 || own === 1) return own;
  if (upazila === 0 || upazila === 1) return 2 + upazila;
  if (own !== null) return 4;
  if (upazila !== null) return 5;
  if (query.words.length < 2) return null;
  const has = (list: string[], word: string) => list.some((name) => name.includes(word));
  const all = [...names.own, ...names.upazila, ...names.district];
  return query.words.every((word) => has(all, word)) && query.words.some((word) => has(names.own, word)) ? 6 : null;
}
