"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LocateError, locationPermission, mayAskHere, myPlace, type Found } from "@/lib/climate/locate";
import type { KeptPlace } from "@/lib/climate/types";
import { keepFresh } from "@/lib/live";

// Futels Climate shows the weather where the visitor is, once they allow it. When the page opens, the browser asks for
// the location; if they allow it, their union is found, and found again every few minutes, so it changes by itself
// when they travel. If they refuse, the page doesn't ask again by itself, only when they tap "use my location".

const EVERY = 10 * 60_000;
const DAY = 24 * 3600_000;
const REFUSED = "futels-climate-location-refused";
const RELOADED = "futels-climate-reloaded";

export type Locating =
  | "idle" // not looking
  | "asking" // the browser is asking for permission
  | "finding"
  | "found" // the page follows the visitor
  | "rough" // only the district could be told
  | "outside" // not in Bangladesh
  | "denied"
  | "notFound";

const flag = {
  get: () => {
    try {
      return localStorage.getItem(REFUSED) !== null;
    } catch {
      return false;
    }
  },
  set: (refused: boolean) => {
    try {
      if (refused) localStorage.setItem(REFUSED, "1");
      else localStorage.removeItem(REFUSED);
    } catch {
      /* not remembered; fine */
    }
  },
};

/** Opens this same page with a full page load, so that it may ask for the location. False when that didn't help before. */
function reloadOnce(): boolean {
  try {
    if (sessionStorage.getItem(RELOADED)) return false;
    sessionStorage.setItem(RELOADED, "1");
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}
function reloadWorked() {
  try {
    sessionStorage.removeItem(RELOADED);
  } catch {
    /* fine */
  }
}

/**
 * @param following whether the page shows the visitor's own place (not one they picked by hand)
 * @param last the place shown now
 * @param onFound called with the visitor's place each time it is found
 */
export function useMyPlace(following: boolean, last: KeptPlace, onFound: (place: KeptPlace) => void) {
  const [locating, setLocating] = useState<Locating>("idle");
  const latest = useRef({ last, onFound });
  useEffect(() => {
    latest.current = { last, onFound };
  });
  const run = useRef(0); // a newer search, or a place picked by hand, makes the older search's answer not count
  const abandon = useCallback(() => void run.current++, []);

  const find = useCallback(async (tapped: boolean): Promise<Found | null> => {
    // Never ask before the page has been seen.
    if (document.visibilityState === "hidden") throw new Error("not seen yet");
    const mine = ++run.current;
    const say = (state: Locating) => {
      if (run.current === mine) setLocating(state);
    };
    const { last } = latest.current;
    try {
      if (!("geolocation" in navigator)) throw new LocateError("notFound");
      if (!mayAskHere()) {
        if ((tapped || !flag.get()) && reloadOnce()) return null;
        throw new LocateError("notFound");
      }
      reloadWorked();
      const permission = await locationPermission(() => say("finding"));
      if (permission === "denied") throw new LocateError("denied");
      // Without a yes that still counts, the browser would ask. By itself the page does that only when the visitor
      // hasn't refused, and (some browsers forget a yes after each visit) at most once a day.
      if (!tapped && permission !== "granted" && (flag.get() || (last.seen && Date.now() - last.seen < DAY))) {
        say("idle");
        return null;
      }
      say(permission === "granted" ? "finding" : "asking");
      const found = await myPlace(last, tapped);
      flag.set(false);
      if (run.current !== mine) return null;
      setLocating(!found ? "outside" : found.rough ? "rough" : "found");
      if (found) latest.current.onFound(found.place);
      return found;
    } catch (error) {
      const why = error instanceof LocateError ? error.why : "notFound";
      if (why === "denied") flag.set(true);
      say(why);
      throw error; // so that keepFresh looks again soon: the internet or the permission may come back
    }
  }, []);

  useEffect(() => {
    if (!following) return;
    const stop = keepFresh(async () => void (await find(false)), EVERY);
    return () => {
      abandon();
      stop();
    };
  }, [following, find, abandon]);

  /** Someone tapped "use my location". Gives what was found, null when nothing was (`locating` says why). */
  const locate = useCallback(() => find(true).catch(() => null), [find]);
  /** Someone picked a place by hand: a search still going on no longer counts. */
  const cancel = useCallback(() => {
    abandon();
    setLocating("idle");
  }, [abandon]);
  return { locating, locate, cancel };
}
