"use client";

import { AuthenticateWithRedirectCallback } from "@clerk/nextjs";
import Link from "next/link";
import { useEffect, useState } from "react";

/** Where Google sends people back to: finish the sign-in, then open where they were going. */
export function SsoCallback({ destination }: { destination: string }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 10000);
    return () => clearTimeout(timer);
  }, []);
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
      <AuthenticateWithRedirectCallback
        signInUrl="/login"
        signUpUrl="/signup"
        secondFactorUrl="/login"
        signInForceRedirectUrl={destination}
        signUpForceRedirectUrl={destination}
      />
    </div>
  );
}
