"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { keepFresh } from "@/lib/live";

// What makes a page live: a clock that moves once a minute, and JSON that is fetched again every few minutes.

const MINUTE = 60_000;

function subscribeClock(changed: () => void) {
  // Looked at every few seconds so the minute turns on time; React only draws again once the minute has changed.
  const timer = setInterval(changed, 5_000);
  document.addEventListener("visibilitychange", changed); // back from the background: catch up at once
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", changed);
  };
}
const thisMinute = () => Math.floor(Date.now() / MINUTE) * MINUTE;

/** The current minute (ms). 0 while the page is still as it was built on the server. */
export const useMinute = (): number => useSyncExternalStore(subscribeClock, thisMinute, () => 0);

type Held<T> = { url: string; data: T | null; failed: boolean };

/**
 * JSON from an address, fetched again every `every` ms while the page is open. When a later fetch fails, the last good
 * answer stays; `failed` is only true when there is none to show. Without an address (null) it does nothing.
 */
export function useLive<T>(url: string | null, every: number): { data: T | null; failed: boolean; retry: () => void } {
  const [held, setHeld] = useState<Held<T> | null>(null);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (!url) return;
    let open = true;
    const stop = keepFresh(async (signal) => {
      try {
        const res = await fetch(url, { signal });
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as T;
        if (open) setHeld({ url, data, failed: false });
      } catch (error) {
        if (open) setHeld((was) => (was?.url === url && was.data ? was : { url, data: null, failed: true }));
        throw error;
      }
    }, every);
    return () => {
      open = false;
      stop();
    };
  }, [url, every, tries]);
  const retry = useCallback(() => {
    setHeld(null);
    setTries((n) => n + 1);
  }, []);
  const mine = held !== null && held.url === url ? held : null; // an answer for the address before this one doesn't count
  return { data: mine?.data ?? null, failed: mine?.failed ?? false, retry };
}
