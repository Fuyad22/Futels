"use client";

import NextLink from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";

/**
 * A link to another page of the site, for the public pages. next/link by itself fetches every linked page that comes into
 * view: 5 to 11 of them while a phone is still busy with the page being opened, and 25 more at the footer. This one fetches
 * a page when someone reaches for its link: a finger down, the mouse over it or the keyboard on it. The tap that follows
 * finds it on its way, and nobody pays for pages they don't open.
 */
export function Link({ href, ...props }: Omit<ComponentProps<typeof NextLink>, "href" | "prefetch"> & { href: string }) {
  const router = useRouter();
  const fetchPage = () => router.prefetch(href);
  return <NextLink {...props} href={href} prefetch={false} onTouchStart={fetchPage} onMouseEnter={fetchPage} onFocus={fetchPage} />;
}
