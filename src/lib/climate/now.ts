import type { DistrictClimate, NowWeather } from "./types";

// "Right now" from the hourly forecast. A forecast is fetched about every half hour and can sit in a cache, on an
// open page or on a phone without internet for a while; picking the right moment out of its hours keeps "now" true
// for all that time. No browser or server code here: the page, the weather box, the API and the Chrome extension
// (scripts/build-plugins.mjs) all use this one function.

const HOUR = 3600_000;

/**
 * The weather at the moment `at` (ms). Between two hours the numbers move evenly from one to the next; the picture
 * is the hour's own. Null when the forecast doesn't reach that moment, so old numbers are never shown as "now".
 */
export function nowAt(d: Pick<DistrictClimate, "now" | "hours">, at: number): NowWeather | null {
  if (!d.hours?.length) return d.now; // an answer cached before the hours were added
  let i = -1;
  while (i + 1 < d.hours.length && Date.parse(d.hours[i + 1].time) <= at) i++;
  if (i < 0) return d.now; // this device's clock is a little behind
  const a = d.hours[i], b = d.hours[i + 1];
  const part = (at - Date.parse(a.time)) / HOUR;
  if (part >= 1) return null;
  const between = (x: number, y: number | undefined) => (y === undefined ? x : x + (y - x) * part);
  return {
    temp: Math.round(between(a.temp, b?.temp) * 10) / 10,
    feels: Math.round(between(a.feels, b?.feels) * 10) / 10,
    humidity: Math.round(between(a.humidity, b?.humidity)),
    wind: Math.round(between(a.wind, b?.wind)),
    symbol: a.symbol,
  };
}
