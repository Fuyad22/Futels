// Which sky Futels Climate shows: from the forecast's weather, the wind and where the sun is right now.
// The drawing itself is in sky-engine.ts; this part has no browser code, so it is tested on its own.

export type Condition = "clear" | "partly" | "cloudy" | "fog" | "lightrain" | "rain" | "heavyrain" | "thunder";
export type Phase = "day" | "dusk" | "night";
export type Advice = "thunder" | "heavyrain" | "windy" | "hot" | "cold" | "rain" | "fog" | "lightrain" | "dry";

export type SkyScene = {
  condition: Condition;
  phase: Phase;
  /** km/h: slants the rain and moves the clouds. */
  wind: number;
  /** The sun's height above the horizon, degrees: the drawn sun sits higher or lower with it. */
  sun: number;
  /** The sky's colours, top to bottom. White text stays readable on every one (tests/climate-sky.test.ts). */
  colours: [string, string, string];
};

/** The MET Norway symbol, in the few kinds the page draws. */
export function conditionOf(symbol: string): Condition {
  if (symbol.includes("thunder")) return "thunder";
  if (symbol.startsWith("heavy")) return "heavyrain";
  if (symbol.startsWith("light") && /rain|sleet|snow/.test(symbol)) return "lightrain";
  if (/rain|sleet|snow/.test(symbol)) return "rain";
  if (symbol.startsWith("fog")) return "fog";
  if (symbol.startsWith("cloudy")) return "cloudy";
  if (symbol.startsWith("partlycloudy") || symbol.startsWith("fair")) return "partly";
  return "clear";
}

/** The sun's height above the horizon in degrees (below zero at night), good to about a degree. */
export function sunElevation(at: number, lat: number, lon: number): number {
  const rad = Math.PI / 180;
  const n = at / 86400_000 + 2440587.5 - 2451545; // days since noon on 1 January 2000
  const meanLon = 280.46 + 0.9856474 * n;
  const g = (357.528 + 0.9856003 * n) * rad;
  const ecl = (meanLon + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
  const tilt = 23.44 * rad;
  const dec = Math.asin(Math.sin(tilt) * Math.sin(ecl));
  const ra = Math.atan2(Math.cos(tilt) * Math.sin(ecl), Math.cos(ecl));
  const sidereal = (280.46062 + 360.98564737 * n + lon) * rad;
  const hour = sidereal - ra;
  return Math.asin(Math.sin(lat * rad) * Math.sin(dec) + Math.cos(lat * rad) * Math.cos(dec) * Math.cos(hour)) / rad;
}

export const phaseOf = (elevation: number): Phase => (elevation > 7 ? "day" : elevation > -5 ? "dusk" : "night");

type Colours = [string, string, string];
export const SKIES: Record<"clear" | "hot" | "cloudy" | "fog" | "rain" | "heavy" | "thunder", Record<Phase, Colours>> = {
  clear: { day: ["#1554a0", "#1f68b6", "#2f77c1"], dusk: ["#2b2d6e", "#7a3f7d", "#b2523c"], night: ["#070d24", "#10204a", "#1d3566"] },
  hot: { day: ["#8a3b1e", "#a34c1f", "#b05824"], dusk: ["#4a2350", "#93403f", "#b2522c"], night: ["#170d24", "#2c1a3c", "#4a2a45"] },
  cloudy: { day: ["#3f5468", "#4e6679", "#5b7387"], dusk: ["#2f3550", "#4f4a66", "#7a5a68"], night: ["#111a28", "#1b2738", "#28374b"] },
  fog: { day: ["#4f5b63", "#5d6a72", "#69757c"], dusk: ["#423f4f", "#5d5560", "#75656a"], night: ["#1a2129", "#28313a", "#37414b"] },
  rain: { day: ["#24384c", "#304a62", "#3f5d78"], dusk: ["#232a42", "#363c58", "#514d69"], night: ["#0c1520", "#152332", "#1f3246"] },
  heavy: { day: ["#182735", "#22384c", "#2f4a61"], dusk: ["#191f31", "#282d45", "#3b3a54"], night: ["#080f18", "#101b28", "#1a2a3b"] },
  thunder: { day: ["#151a2c", "#222a45", "#343c5e"], dusk: ["#17152c", "#282343", "#40355a"], night: ["#090b17", "#131629", "#20243d"] },
};

/** From this temperature a dry sky turns warm (the page's first heat level, levels.ts). */
export const HOT = 36;
const COLD = 10;
const WINDY = 40;

export function skyOf(w: { condition: Condition; temp: number | null; wind: number; sun: number }): SkyScene {
  const phase = phaseOf(w.sun);
  const c = w.condition;
  const kind =
    c === "thunder" ? "thunder" : c === "heavyrain" ? "heavy" : c === "rain" || c === "lightrain" ? "rain"
    : c === "fog" || c === "cloudy" ? c : w.temp !== null && w.temp >= HOT ? "hot" : "clear";
  return { condition: c, phase, wind: w.wind, sun: w.sun, colours: SKIES[kind][phase] };
}

/** The one thing worth doing about this weather. `rain` is the day's total in mm, so "dry" is never said before a wet evening. */
export function adviceOf(w: { condition: Condition; high: number | null; low: number | null; wind: number; rain: number }): Advice {
  if (w.condition === "thunder") return "thunder";
  if (w.condition === "heavyrain" || w.rain >= 50) return "heavyrain";
  if (w.wind >= WINDY) return "windy";
  if (w.high !== null && w.high >= HOT) return "hot";
  if (w.condition === "rain" || w.rain >= 5) return "rain";
  if (w.low !== null && w.low <= COLD) return "cold";
  if (w.condition === "fog") return "fog";
  if (w.condition === "lightrain" || w.rain >= 0.5) return "lightrain";
  return "dry";
}
