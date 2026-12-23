import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { metresBetween, myPlace, whereAmI } from "@/lib/climate/locate";
import type { ChosenPlace, KeptPlace } from "@/lib/climate/types";

const area: ChosenPlace & { lat: number } = { id: "u2398", kind: "union", bn: "ছোটবগী", en: "Chhotobagi", upazila: { bn: "আমতলী", en: "Amtali" }, district: "barguna", lat: 22 };
type Reading = [lat: number, lon: number, accuracy: number] | number; // a number: that error code

describe("finding the visitor's own union", () => {
  let readings: Reading[];
  const ask = vi.fn();
  const send = vi.fn();
  beforeEach(() => {
    vi.stubGlobal("navigator", {
      geolocation: {
        getCurrentPosition: (ok: (p: unknown) => void, no: (e: unknown) => void, options: PositionOptions) => {
          ask(options);
          const next = readings.shift()!;
          if (typeof next === "number") no({ code: next });
          else ok({ coords: { latitude: next[0], longitude: next[1], accuracy: next[2] } });
        },
      },
    });
    vi.stubGlobal("fetch", send);
    send.mockResolvedValue({ ok: true, json: async () => ({ place: null, area }) });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("uses the quick position when it is exact enough, and GPS when it isn't", async () => {
    readings = [[22, 90, 100]];
    expect(await whereAmI(0)).toEqual({ lat: 22, lon: 90, accuracy: 100 });
    expect(ask).toHaveBeenCalledTimes(1);
    readings = [[22, 90, 3000], [22.01, 90.01, 12]];
    expect((await whereAmI(0)).accuracy).toBe(12);
    expect(ask).toHaveBeenLastCalledWith(expect.objectContaining({ enableHighAccuracy: true }));
    readings = [[22, 90, 3000], 3]; // no GPS indoors: the first one still helps
    expect((await whereAmI(0)).accuracy).toBe(3000);
    readings = [3, 3];
    await expect(whereAmI(0)).rejects.toMatchObject({ why: "notFound" });
  });

  it("doesn't ask a second time after a no", async () => {
    readings = [1];
    ask.mockClear();
    await expect(whereAmI(0)).rejects.toMatchObject({ why: "denied" });
    expect(ask).toHaveBeenCalledTimes(1);
  });

  it("sends the position once, rounded to about 100 m, and remembers where that was", async () => {
    readings = [[22.016712, 90.099967, 40]];
    const found = await myPlace(null);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith("/api/places", expect.objectContaining({ method: "POST", body: '{"lat":22.017,"lon":90.1}' }));
    expect(found).toMatchObject({ rough: false, place: { id: "u2398", kind: "union", district: "barguna", auto: true, at: [22.017, 90.1] } });
    expect(found!.place).not.toHaveProperty("lat");
  });

  it("sends nothing while the visitor hasn't moved, and looks again when they have", async () => {
    const last: KeptPlace = { ...area, auto: true, at: [22.017, 90.1], seen: 1 };
    readings = [[22.0185, 90.1012, 30]];
    const same = await myPlace(last);
    expect(send).not.toHaveBeenCalled();
    expect(same!.place).toMatchObject({ id: "u2398", at: [22.017, 90.1] }); // still measured from where it was looked up
    expect(same!.place.seen).toBeGreaterThan(1);
    readings = [[22.05, 90.1, 30]];
    await myPlace(last);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("stays when a rough position still covers the old place, unless the visitor asked", async () => {
    const last: KeptPlace = { ...area, auto: true, at: [22.017, 90.1], seen: 1 };
    const rough: Reading = [22.06, 90.1, 9_000]; // almost 5 km off, but only known to within 9 km
    readings = [rough, rough];
    expect((await myPlace(last))!.place).toMatchObject({ id: "u2398", at: [22.017, 90.1] });
    expect(send).not.toHaveBeenCalled();
    readings = [rough, rough];
    await myPlace(last, true);
    expect(send).toHaveBeenCalledTimes(1);
    readings = [[22.2, 90.1, 9_000], [22.2, 90.1, 9_000]]; // 20 km off: moved for sure
    await myPlace(last);
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("trusts only the district when the position is rough", async () => {
    readings = [[22, 90, 25_000], [22, 90, 25_000]];
    const found = await myPlace(null);
    expect(found).toMatchObject({ rough: true, place: { id: "barguna", kind: "district", auto: true } });
    expect(found!.place.at).toBeUndefined(); // so the next look asks again
  });

  it("says so outside Bangladesh, and sends nothing from another country", async () => {
    readings = [[51.5, -0.12, 20]];
    expect(await myPlace(null)).toBeNull();
    expect(send).not.toHaveBeenCalled();
    send.mockResolvedValue({ ok: true, json: async () => ({ place: null, area: null }) });
    readings = [[22.57, 88.36, 20]]; // Kolkata: only the boundaries can tell
    expect(await myPlace(null)).toBeNull();
  });

  it("counts no internet as not found", async () => {
    send.mockRejectedValue(new TypeError("offline"));
    readings = [[22, 90, 20]];
    await expect(myPlace(null)).rejects.toMatchObject({ why: "notFound" });
  });

  it("measures short distances", () => {
    expect(metresBetween([23.8, 90.4], [23.81, 90.4])).toBeCloseTo(1113, 0);
    expect(metresBetween([23.8, 90.4], [23.8, 90.41])).toBeCloseTo(1018.5, 0);
  });
});
