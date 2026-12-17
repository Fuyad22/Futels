"use client";

import { useEffect } from "react";

/**
 * Until December 2026 the farmer app itself lived at /futels-agriculture, so phones that added it to the home
 * screen open this address as an app (no browser bar). Those are sent on to the app, which is now at
 * /futels-agriculture/app; the old app links' #/… part goes with them. Ordinary visits stay on the page.
 */
export function AgriStandaloneToApp() {
  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone) window.location.replace(`/futels-agriculture/app${window.location.hash}`);
  }, []);
  return null;
}
