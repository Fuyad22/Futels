import "server-only";
import list from "@/data/bd-unions.json";
import { DISTRICTS, OLD_SPELLINGS } from "./districts";
import { foldName, placeQuery, rankPlace, type FoldedNames } from "./place-search";
import type { ClimatePlace } from "./types";

// The places below the 64 districts that a forecast can be given for: every union, paurashava and city area, from
// src/data/bd-unions.json (built by scripts/build-unions.mjs, which also says where the names come from).

type Row = [id: string, kind: "u" | "p" | "c", group: number, bn: string, en: string, lat: number, lon: number];
const { groups, places, units } = list as unknown as {
  /** Upazilas and cities: district key, Bangla name, English name. */
  groups: [string, string, string][];
  places: Row[];
  /** For each boundary in bd-places.json, by its position there, the place it belongs to. */
  units: number[];
};

const KINDS = { u: "union", p: "paurashava", c: "city" } as const;

function toPlace([id, kind, group, bn, en, lat, lon]: Row): ClimatePlace {
  const [district, upBn, upEn] = groups[group];
  return { id, kind: KINDS[kind], bn, en, upazila: { bn: upBn, en: upEn }, district, lat, lon };
}

let byId: Map<string, Row> | undefined;

/** A place by its id ("u2433"), or a district by its key ("barguna": its town). Null when there is no such place. */
export function findPlace(id: string): ClimatePlace | null {
  const d = DISTRICTS.find((x) => x.key === id);
  if (d) return { id, kind: "district", bn: d.bn, en: d.en, upazila: null, district: id, lat: d.lat, lon: d.lon };
  byId ??= new Map(places.map((p) => [p[0], p]));
  const row = byId.get(id);
  return row ? toPlace(row) : null;
}

/** The place a boundary of bd-places.json belongs to (a city ward gives its whole area). */
export const placeOfUnit = (unit: number): ClimatePlace => toPlace(places[units[unit]]);

let folded: FoldedNames[] | undefined;
function foldedNames(): FoldedNames[] {
  const upazilas = groups.map(([key, bn, en]) => {
    const d = DISTRICTS.find((x) => x.key === key)!;
    const old = Object.keys(OLD_SPELLINGS).filter((spelling) => OLD_SPELLINGS[spelling] === key);
    return { upazila: [bn, en].map(foldName), district: [d.bn, d.en, ...old].map(foldName) };
  });
  return places.map((p) => ({ own: [foldName(p[3]), foldName(p[4])], ...upazilas[p[2]] }));
}

/**
 * Unions, paurashavas and city areas by name, best match first: by their own name or their upazila's, in Bangla or
 * English, or with the upazila or district added ("Nishanbaria, Barguna"). Without a name, everything in the district.
 */
export function searchPlaces(name: string, district: string | null, limit: number): ClimatePlace[] {
  const query = placeQuery(name);
  if (!query && !district) return [];
  folded ??= foldedNames();
  const found: { row: Row; rank: number }[] = [];
  places.forEach((row, i) => {
    if (district && groups[row[2]][0] !== district) return;
    const rank = query ? rankPlace(query, folded![i]) : 0;
    if (rank !== null) found.push({ row, rank });
  });
  return found.sort((a, b) => a.rank - b.rank).slice(0, limit).map((f) => toPlace(f.row));
}
