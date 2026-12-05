import { describe, expect, it } from "vitest";
import { alertId, isNewAlert, strongestAlerts, warningMessage, welcomeMessage } from "@/lib/climate/alerts";
import { isPushEndpoint } from "@/lib/climate/push";

const day = (date: string, max: number | null, min: number | null, rain = 0, wind = 10) => ({ date, max, min, rain, wind, symbol: "clearsky_day" });

describe("Futels Climate notifications", () => {
  it("finds each kind's strongest day in the next 3 days only", () => {
    const alerts = strongestAlerts({
      days: [day("2026-12-05", 37, 15), day("2026-12-06", 39, 9, 60), day("2026-12-07", 30, 14), day("2026-12-08", 45, 2, 300, 90)],
    });
    expect(alerts).toEqual([
      { kind: "heat", level: 2, value: 39, date: "2026-12-06" },
      { kind: "cold", level: 1, value: 9, date: "2026-12-06" },
      { kind: "rain", level: 1, value: 60, date: "2026-12-06" },
    ]);
    expect(strongestAlerts({ days: [day("2026-12-05", 30, 15)] })).toEqual([]);
  });

  it("sends a warning once, and again only if it gets stronger", () => {
    const hot = { kind: "heat" as const, level: 2, value: 39, date: "2026-12-06" };
    expect(isNewAlert(hot, [])).toBe(true);
    expect(isNewAlert(hot, [alertId(hot)])).toBe(false);
    expect(isNewAlert({ ...hot, level: 1 }, [alertId(hot)])).toBe(false);
    expect(isNewAlert({ ...hot, level: 3 }, [alertId(hot)])).toBe(true);
    expect(isNewAlert({ ...hot, date: "2026-12-07" }, [alertId(hot)])).toBe(true);
  });

  it("writes the warning in plain words, soonest day first", () => {
    const now = Date.parse("2026-12-05T01:00:00Z"); // 7 am in Dhaka, Saturday 5 December
    const alerts = [
      { kind: "rain" as const, level: 1, value: 62.4, date: "2026-12-07" },
      { kind: "heat" as const, level: 2, value: 39, date: "2026-12-06" },
    ];
    expect(warningMessage("dhaka", alerts, "en", now)).toEqual({
      title: "Dhaka: weather warning",
      body: "Tomorrow (Sunday): Very hot, high of 39 °C. Monday: Heavy rain, 62 mm of rain.",
    });
    const bn = warningMessage("dhaka", alerts, "bn", now);
    expect(bn.title).toBe("ঢাকা: আবহাওয়ার সতর্কতা");
    expect(bn.body).toBe("আগামীকাল (রবিবার): খুব গরম, সর্বোচ্চ ৩৯ °C। সোমবার: ভারী বৃষ্টি, ৬২ মিমি বৃষ্টি।");
    expect(welcomeMessage("sylhet", "bn").body).toContain("সিলেট জেলায়");
  });

  it("only sends to real push services", () => {
    expect(isPushEndpoint("https://fcm.googleapis.com/fcm/send/abc:123")).toBe(true);
    expect(isPushEndpoint("https://updates.push.services.mozilla.com/wpush/v2/abc")).toBe(true);
    expect(isPushEndpoint("https://wns2-par02p.notify.windows.com/w/?token=abc")).toBe(true);
    expect(isPushEndpoint("https://web.push.apple.com/abc")).toBe(true);
    for (const bad of [
      "http://fcm.googleapis.com/fcm/send/abc",
      "https://fcm.googleapis.com:8443/x",
      "https://fcm.googleapis.com.evil.com/x",
      "https://evilnotify.windows.com/x",
      "https://notify.windows.com/x",
      "https://user:pw@fcm.googleapis.com/x",
      "https://169.254.169.254/latest",
      "https://localhost/x",
      "not a url",
    ]) {
      expect(isPushEndpoint(bad), bad).toBe(false);
    }
  });
});
