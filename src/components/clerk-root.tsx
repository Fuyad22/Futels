import type { ReactNode } from "react";
import { ClerkProvider } from "@clerk/nextjs";
import { clerkAppearance } from "@/lib/clerk-appearance";
import "@/app/workspace.css";

/**
 * Clerk for the pages that show sign-in UI: log in, sign up and the signed-in pages.
 * Public pages leave it out, so visitors don't download Clerk's scripts (about 180 KB).
 */
export function ClerkRoot({ children }: { children: ReactNode }) {
  return (
    <ClerkProvider signInUrl="/login" signUpUrl="/signup" appearance={clerkAppearance}>
      {/* Open the connection to Clerk while the page is still arriving, so its scripts start sooner. */}
      <link rel="preconnect" href="https://clerk.futels.com" crossOrigin="" />
      {children}
    </ClerkProvider>
  );
}
