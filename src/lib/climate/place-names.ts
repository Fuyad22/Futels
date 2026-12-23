import { DISTRICTS, type District } from "./districts";
import type { ChosenPlace } from "./types";

// How a place is written out, on the page, in the picker and in the weather box. No server code: the browser uses it.

type Lang = "bn" | "en";

const KINDS = { union: { bn: "ইউনিয়ন", en: "Union" }, paurashava: { bn: "পৌরসভা", en: "Paurashava" } } as const;

/** "তালতলি উপজেলা" / "Taltali upazila"; a big city's own area ("ঢাকা মহানগর") stays as it is. */
export function upazilaName(upazila: { bn: string; en: string }, lang: Lang): string {
  if (lang === "bn") return upazila.bn.endsWith("মহানগর") ? upazila.bn : `${upazila.bn} উপজেলা`;
  return upazila.en.endsWith(" city") ? upazila.en : `${upazila.en} upazila`;
}

/** Where a place below the district is: "ইউনিয়ন · তালতলি উপজেলা, বরগুনা" / "Union · Taltali upazila, Barguna". */
export function placeLine(place: ChosenPlace, lang: Lang): string {
  if (!place.upazila) return "";
  const district = DISTRICTS.find((d) => d.key === place.district)?.[lang] ?? "";
  const upazila = upazilaName(place.upazila, lang);
  const where = upazila.startsWith(district) && /মহানগর$| city$/.test(upazila) ? upazila : `${upazila}, ${district}`;
  return place.kind === "union" || place.kind === "paurashava" ? `${KINDS[place.kind][lang]} · ${where}` : where;
}

/** The same in few words, for the weather box: "তালতলি, বরগুনা" / "Taltali, Barguna"; empty for a district. */
export function placeWhere(place: ChosenPlace, lang: Lang): string {
  if (!place.upazila) return "";
  const upazila = place.upazila[lang];
  if (/মহানগর$| city$/.test(upazila)) return upazila;
  const district = DISTRICTS.find((d) => d.key === place.district)?.[lang] ?? "";
  // Many districts have an upazila of the same name, or a "sadar" one named after them.
  return upazila.startsWith(district) ? upazila : `${upazila}, ${district}`;
}

/** A district as a place: its town's weather. */
export const districtPlace = (d: District): ChosenPlace => ({ id: d.key, kind: "district", bn: d.bn, en: d.en, upazila: null, district: d.key });
