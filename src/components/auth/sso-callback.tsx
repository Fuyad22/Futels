"use client";

import { useClerk } from "@clerk/nextjs";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { DownloadStarted, isFileDestination } from "@/components/auth/download-started";

/**
 * Where Google sends people back to: finish the sign-in, then open where they were going.
 * Clerk's own component moves on with Next's page router, which for a file (an Android app) tries to fetch the
 * whole file as a page and hangs. So the move here is a plain browser redirect.
 */
export function SsoCallback({ destination }: { destination: string }) {
  const clerk = useClerk();
  const started = useRef(false);
  const [slow, setSlow] = useState(false);
  // The login is finished and the file has been asked for: say so (a download never replaces this page).
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 10000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!clerk.loaded || started.current) return;
    started.current = true;
    const go = async (to: string) => {
      if (isFileDestination(to)) setDownloading(true);
      window.location.assign(to);
    };
    clerk
      .handleRedirectCallback(
        {
          signInUrl: "/login",
          signUpUrl: "/signup",
          secondFactorUrl: "/login",
          signInForceRedirectUrl: destination,
          signUpForceRedirectUrl: destination,
        },
        go,
      )
      .catch(() => go("/login"));
  }, [clerk, clerk.loaded, destination]);

  if (downloading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-paper px-4">
        <DownloadStarted file={destination} />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-paper px-4 text-center text-[15px] text-muted">
      <p>Signing you in…</p>
      {slow ? (
        <p className="text-[13.5px]">
          Taking longer than it should?{" "}
          <a href={destination} className="font-medium text-ink underline underline-offset-4">
            Continue
          </a>{" "}
          or{" "}
          <Link href="/login" className="font-medium text-ink underline underline-offset-4">
            go back to the login
          </Link>
          .
        </p>
      ) : null}
    </div>
  );
}
