import { DISTRICTS, OLD_SPELLINGS, type District } from "./districts";
import { foldName, placeQuery, rankOf, rankPlace, type FoldedNames } from "./place-search";
import type { ChosenPlace, PlaceList } from "./types";

// The list of every union, paurashava and city area (public/data/bd-unions.json), and searching in it. Browser code
// without React: the website's picker (components/climate-place-picker.tsx) and the Chrome extension
// (scripts/build-plugins.mjs) both use it.

const SHOW_AT_MOST = 60;
const KINDS = { p: "paurashava", c: "city" } as const;

let listRequest: Promise<PlaceList> | null = null;
/** The list, fetched once per visit. `site` is for code that doesn't run on the website itself. */
export function loadList(site = ""): Promise<PlaceList> {
  listRequest ??= fetch(`${site}/data/bd-unions.json`)
    .then((res) => (res.ok ? (res.json() as Promise<PlaceList>) : Promise.reject(new Error(String(res.status)))))
    .catch((error) => {
      listRequest = null; // so that trying again fetches again
      throw error;
    });
  return listRequest;
}

/** A district's places, by upazila. */
export function placesIn(list: PlaceList, district: string) {
  return (list.districts[district] ?? []).map(([bn, en, places]) => {
    const upazila = { bn, en };
    return {
      upazila,
      places: places.map(([id, placeBn, placeEn, kind]): ChosenPlace => ({ id, kind: kind ? KINDS[kind] : "union", bn: placeBn, en: placeEn, upazila, district })),
    };
  });
}

const namesOf = (d: District) => [d.bn, d.en, ...Object.keys(OLD_SPELLINGS).filter((old) => OLD_SPELLINGS[old] === d.key)].map(foldName);

type Option = { place: ChosenPlace; names: FoldedNames };
const optionsOf = new WeakMap<PlaceList, Option[]>();
/** Every place with its names ready for searching: made at the first search, then kept. */
function options(list: PlaceList): Option[] {
  let all = optionsOf.get(list);
  if (!all) {
    all = DISTRICTS.flatMap((d) => {
      const district = namesOf(d);
      return placesIn(list, d.key).flatMap(({ upazila, places }) => {
        const names = [foldName(upazila.bn), foldName(upazila.en)];
        return places.map((place) => ({ place, names: { own: [foldName(place.bn), foldName(place.en)], upazila: names, district } }));
      });
    });
    optionsOf.set(list, all);
  }
  return all;
}

/**
 * What was typed, against every name, best match first; null when nothing was typed. Between equally good matches the
 * ones in the district `near` come first. Without the list (it is still loading) only districts are found.
 */
export function searchList(typed: string, list: PlaceList | null, near: string | null): { districts: District[]; places: ChosenPlace[]; more: boolean } | null {
  const q = placeQuery(typed);
  if (!q) return null;
  const districts = DISTRICTS.map((d) => ({ d, rank: rankOf(q.whole, namesOf(d)) }))
    .filter((x): x is { d: District; rank: number } => x.rank !== null)
    .sort((a, b) => a.rank - b.rank)
    .map((x) => x.d);
  const places = (list ? options(list) : [])
    .map(({ place, names }) => ({ place, rank: rankPlace(q, names) }))
    .filter((x): x is { place: ChosenPlace; rank: number } => x.rank !== null)
    .sort((a, b) => a.rank - b.rank || Number(b.place.district === near) - Number(a.place.district === near));
  return { districts, places: places.slice(0, SHOW_AT_MOST).map((x) => x.place), more: places.length > SHOW_AT_MOST };
}
