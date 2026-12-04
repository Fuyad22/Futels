// When Futels Climate flags a day: Futels' own levels, read from the forecast. They are not the Bangladesh
// Meteorological Department's official warnings, and the page says so and links to BMD.

export type AlertKind = "heat" | "cold" | "rain" | "wind";

/** Each kind's levels, mildest first: [threshold, level 1..n]. */
export const LEVELS: Record<AlertKind, number[]> = {
  heat: [36, 38, 40, 42], // °C, the day's high at or above
  cold: [10, 8, 6], // °C, the night's low at or below
  rain: [50, 100], // mm over the day, at or above
  wind: [40, 62], // km/h, at or above
};

/** 0 = nothing to flag, 1.. = how strong. */
export function levelOf(kind: AlertKind, value: number): number {
  const steps = LEVELS[kind];
  let level = 0;
  steps.forEach((threshold, i) => {
    if (kind === "cold" ? value <= threshold : value >= threshold) level = i + 1;
  });
  return level;
}
