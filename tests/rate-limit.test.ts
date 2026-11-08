import { afterEach, describe, expect, it, vi } from "vitest";
import { isRateLimited } from "@/lib/rate-limit";

describe("rate limit", () => {
  afterEach(() => vi.useRealTimers());

  it("allows the limit, then blocks", () => {
    const key = `test:${Math.random()}`;
    for (let i = 0; i < 5; i++) expect(isRateLimited(key, 5, 60_000)).toBe(false);
    expect(isRateLimited(key, 5, 60_000)).toBe(true);
  });

  it("opens again after the window", () => {
    vi.useFakeTimers();
    const key = `test:${Math.random()}`;
    for (let i = 0; i < 3; i++) isRateLimited(key, 2, 1_000);
    expect(isRateLimited(key, 2, 1_000)).toBe(true);
    vi.advanceTimersByTime(1_500);
    expect(isRateLimited(key, 2, 1_000)).toBe(false);
  });

  it("keeps different people apart", () => {
    const a = `a:${Math.random()}`, b = `b:${Math.random()}`;
    for (let i = 0; i < 3; i++) isRateLimited(a, 2, 60_000);
    expect(isRateLimited(a, 2, 60_000)).toBe(true);
    expect(isRateLimited(b, 2, 60_000)).toBe(false);
  });
});
