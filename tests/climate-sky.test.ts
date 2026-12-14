import { describe, expect, it } from "vitest";
import { adviceOf, conditionOf, phaseOf, SKIES, skyOf, sunElevation } from "@/lib/climate/sky";

const DHAKA = [23.81, 90.41] as const;
const sunIn = (local: string) => sunElevation(Date.parse(`${local}+06:00`), ...DHAKA);

describe("the sky follows the sun", () => {
  it("knows the sun's height over Dhaka", () => {
    // Noon height = 90 - latitude + the sun's declination: about 42.8 on the shortest day, 89.6 on the longest.
    expect(sunIn("2026-12-21T11:56:00")).toBeCloseTo(42.8, 0);
    expect(sunIn("2026-06-21T12:00:00")).toBeGreaterThan(88);
    // Dhaka's sunset on 15 December is about 5:13 pm, its sunrise about 6:31 am.
    expect(Math.abs(sunIn("2026-12-15T17:13:00"))).toBeLessThan(1.5);
    expect(Math.abs(sunIn("2026-12-15T06:31:00"))).toBeLessThan(1.5);
    expect(sunIn("2026-12-15T00:00:00")).toBeLessThan(-60);
  });
  it("turns it into day, dusk and night", () => {
    expect(phaseOf(sunIn("2026-12-15T13:00:00"))).toBe("day");
    expect(phaseOf(sunIn("2026-12-15T17:15:00"))).toBe("dusk");
    expect(phaseOf(sunIn("2026-12-15T21:00:00"))).toBe("night");
    // In June it is still light at 6 pm.
    expect(phaseOf(sunIn("2026-06-15T18:00:00"))).toBe("day");
  });
});

describe("the sky follows the weather", () => {
  it("reads MET Norway's symbols", () => {
    expect(["clearsky_day", "fair_night", "partlycloudy_day", "cloudy", "fog", "lightrainshowers_day", "rain", "heavyrain", "heavyrainandthunder"].map(conditionOf))
      .toEqual(["clear", "partly", "partly", "cloudy", "fog", "lightrain", "rain", "heavyrain", "thunder"]);
  });
  it("uses a warm sky only for dry heat", () => {
    const at = { temp: 38, wind: 8, sun: 50 };
    expect(skyOf({ ...at, condition: "clear" }).colours).toEqual(SKIES.hot.day);
    expect(skyOf({ ...at, condition: "rain" }).colours).toEqual(SKIES.rain.day);
    expect(skyOf({ ...at, temp: 30, condition: "clear" }).colours).toEqual(SKIES.clear.day);
  });
  it("keeps white words readable on every sky (WCAG AA, 4.5:1)", () => {
    const light = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    for (const [kind, phases] of Object.entries(SKIES)) {
      for (const [phase, colours] of Object.entries(phases)) {
        for (const c of colours) expect(1.05 / (light(c) + 0.05), `${kind} ${phase} ${c}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

describe("the advice", () => {
  const fine = { condition: "clear" as const, high: 28, low: 18, wind: 10, rain: 0 };
  it("says the most important thing first", () => {
    expect(adviceOf({ ...fine, condition: "thunder", high: 40 })).toBe("thunder");
    expect(adviceOf({ ...fine, wind: 45 })).toBe("windy");
    expect(adviceOf({ ...fine, high: 37 })).toBe("hot");
    expect(adviceOf({ ...fine, low: 9 })).toBe("cold");
    expect(adviceOf({ ...fine, condition: "fog" })).toBe("fog");
    expect(adviceOf(fine)).toBe("dry");
  });
  it("never says dry when rain comes later in the day", () => {
    expect(adviceOf({ ...fine, rain: 1 })).toBe("lightrain");
    expect(adviceOf({ ...fine, rain: 12 })).toBe("rain");
    expect(adviceOf({ ...fine, rain: 60 })).toBe("heavyrain");
  });
});
