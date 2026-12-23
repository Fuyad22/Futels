import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Names a location in Bangladesh down to its union, paurashava or city-corporation ward,
// for the ফসলবন্ধু farmer app's weather and Futels Climate's "my area". Boundaries: geoBoundaries gbOpen BGD ADM3/ADM4
// (Bangladesh Bureau of Statistics, OCHA ROAP, 2020), CC BY 3.0 IGO. Rebuild the data
// file with futels-agriculture/app/tool/build_places.py, then run scripts/build-unions.mjs: the
// union list points into it by position.

type Unit = {
  n: string; // ADM4 name, e.g. "Bhatera", "Maulvibazar Paurashava", "Ward No-17"
  u: string | null; // upazila
  d: string | null; // district, in the farmer app's spelling (e.g. "Moulvibazar")
  b: [number, number, number, number]; // bounding box, scaled integers
  p: number[][][]; // polygons: [outer ring, ...holes], each a flat [x0, y0, x1, y1, ...]
};
type PlacesFile = { source: string; scale: number; units: Unit[] };

export type PlaceName = {
  kind: "union" | "paurashava" | "ward";
  /** "Bhatera", "Maulvibazar" (paurashava), or the ward number as a string. */
  name: string;
  upazila: string | null;
  district: string | null;
};

let data: PlacesFile | undefined;

function load(): PlacesFile {
  // Read on first use (it's 4 MB); next.config.ts makes sure the file ships with the route.
  data ??= JSON.parse(readFileSync(join(process.cwd(), "src", "data", "bd-places.json"), "utf8")) as PlacesFile;
  return data;
}

function insideRing(x: number, y: number, ring: number[]): boolean {
  let c = false;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    const xi = ring[i], yi = ring[i + 1], xj = ring[j], yj = ring[j + 1];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

/** The boundary containing a point, by its position in the file, or -1 outside Bangladesh's boundaries. */
export function lookupUnit(lat: number, lon: number, file: PlacesFile = load()): number {
  const x = lon * file.scale, y = lat * file.scale;
  return file.units.findIndex(({ b: [x0, y0, x1, y1], p }) =>
    x >= x0 && x <= x1 && y >= y0 && y <= y1 &&
    p.some(([outer, ...holes]) => insideRing(x, y, outer) && !holes.some((h) => insideRing(x, y, h))));
}

/** The union, paurashava or ward of a boundary, by its position in the file. */
export function unitName(index: number, file: PlacesFile = load()): PlaceName {
  const { n, u, d } = file.units[index];
  return describe(n, u, d);
}

/** The union, paurashava or ward containing a point, or null outside Bangladesh's boundaries. */
export function lookupPlace(lat: number, lon: number, file: PlacesFile = load()): PlaceName | null {
  const index = lookupUnit(lat, lon, file);
  return index < 0 ? null : unitName(index, file);
}

export function describe(raw: string, upazila: string | null, district: string | null = null): PlaceName {
  // "Ward No-17", "Ward No-02 (part)", "Ward No-98 (Rest. Area)"
  const ward = raw.match(/^Ward No[-\s.]*0*(\d+)/i);
  if (ward) return { kind: "ward", name: ward[1], upazila, district };
  const clean = raw.replace(/\s*\(.*\)\s*$/, "").trim();
  const paurashava = clean.match(/^(.*?)\s+Paurashava$/i);
  if (paurashava) return { kind: "paurashava", name: paurashava[1], upazila, district };
  return { kind: "union", name: clean, upazila, district };
}
