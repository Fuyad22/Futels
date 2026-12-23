import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { keepFresh } from "@/lib/live";

const MINUTE = 60_000, EVERY = 5 * MINUTE;

describe("keepFresh", () => {
  let page: EventTarget & { visibilityState: string };
  let win: EventTarget;
  let fails: boolean;
  const load = vi.fn(async () => {
    if (fails) throw new Error("no internet");
  });
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(Math, "random").mockReturnValue(0);
    page = Object.assign(new EventTarget(), { visibilityState: "visible" });
    win = new EventTarget();
    vi.stubGlobal("document", page);
    vi.stubGlobal("window", win);
    fails = false;
    load.mockClear();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);
  const see = (state: "visible" | "hidden") => {
    page.visibilityState = state;
    page.dispatchEvent(new Event("visibilitychange"));
  };

  it("loads at once and then every few minutes, until stopped", async () => {
    const stop = keepFresh(load, EVERY);
    expect(load).toHaveBeenCalledTimes(1);
    await wait(4 * MINUTE);
    expect(load).toHaveBeenCalledTimes(1);
    await wait(90_000);
    expect(load).toHaveBeenCalledTimes(2);
    await wait(60 * MINUTE);
    expect(load.mock.calls.length).toBeGreaterThanOrEqual(12);
    const before = load.mock.calls.length;
    stop();
    await wait(60 * MINUTE);
    win.dispatchEvent(new Event("online"));
    expect(load).toHaveBeenCalledTimes(before);
  });

  it("rests while the page can't be seen, and catches up when it is seen again", async () => {
    keepFresh(load, EVERY);
    await wait(0);
    see("hidden");
    await wait(3 * 60 * MINUTE);
    expect(load).toHaveBeenCalledTimes(1);
    see("visible");
    expect(load).toHaveBeenCalledTimes(2);
    await wait(0);
    see("hidden");
    see("visible"); // seen again right away: still fresh
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("tries again after a failure: soon at first, then less often, and at once when the internet is back", async () => {
    fails = true;
    keepFresh(load, EVERY);
    await wait(10 * MINUTE);
    const tries = load.mock.calls.length;
    expect(tries).toBeGreaterThanOrEqual(4);
    expect(tries).toBeLessThanOrEqual(7);
    fails = false;
    win.dispatchEvent(new Event("online"));
    expect(load).toHaveBeenCalledTimes(tries + 1);
    await wait(4 * MINUTE);
    expect(load).toHaveBeenCalledTimes(tries + 1);
  });

  it("gives up on a request that hangs, and never runs two at once", async () => {
    const hanging = vi.fn((signal: AbortSignal) => new Promise<void>((_, no) => signal.addEventListener("abort", () => no(new Error("stopped")))));
    keepFresh(hanging, EVERY);
    win.dispatchEvent(new Event("online"));
    await wait(15_000);
    expect(hanging).toHaveBeenCalledTimes(1);
    await wait(60_000);
    expect(hanging).toHaveBeenCalledTimes(2);
  });

  it("isn't stuck when the device's clock is moved back", async () => {
    keepFresh(load, EVERY);
    await wait(0);
    vi.setSystemTime(Date.now() - 24 * 60 * MINUTE);
    await wait(MINUTE);
    expect(load).toHaveBeenCalledTimes(2);
  });
});
