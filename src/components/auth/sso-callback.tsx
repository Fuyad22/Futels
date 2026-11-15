"use client";

import { HandleSSOCallback } from "@clerk/nextjs";

/** Where Google sends people back to: finish the sign-in, then open where they were going. */
export function SsoCallback({ destination }: { destination: string }) {
  const go = (url: string) => window.location.assign(url);
  return (
    <div className="flex min-h-screen items-center justify-center bg-paper text-[15px] text-muted">
      Signing you in…
      <HandleSSOCallback
        navigateToApp={({ decorateUrl }) => go(decorateUrl(destination))}
        navigateToSignIn={() => go("/fast-login")}
        navigateToSignUp={() => go("/fast-login")}
      />
    </div>
  );
}
