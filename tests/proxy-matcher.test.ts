import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@clerk/nextjs/server", () => ({ clerkMiddleware: () => () => undefined, createRouteMatcher: () => () => false }));

import { config } from "@/proxy";

const runsOn = (url: string) => unstable_doesMiddlewareMatch({ config, nextConfig: {}, url });

describe("the requests that go through the proxy (login check)", () => {
  it("leaves out the site's own pictures and films", () => {
    for (const file of ["/media/home-hero/film-d.mp4", "/media/home-hero/film-p-light.mp4", "/media/home-hero/first-d.webp", "/logo.svg"]) {
      expect(runsOn(file), file).toBe(false);
    }
  });

  it("keeps every page, the private ones and the app downloads", () => {
    for (const page of ["/", "/en", "/dashboard", "/admin/news", "/approvals/x.mp4", "/new", "/oauth/authorize", "/downloads/futels-shield.apk", "/media", "/mediakit", "/en/media/x", "/api/anything"]) {
      expect(runsOn(page), page).toBe(true);
    }
  });
});
