import { getClimate } from "@/lib/climate/cache";
import { embedHtml, readEmbedOptions } from "@/lib/climate/embed";
import { EMBED_POLICY } from "@/lib/climate/embed-policy";
import { getPlaceClimate } from "@/lib/climate/place";

// The Futels Climate weather box for other websites (lib/climate/embed.ts). Free: it shows "Futels Climate" with a
// link back. Each address (place + options) is one small page Vercel's CDN keeps for 10 minutes, and the options are
// checked strictly, so nobody can make up endless addresses. The box draws "right now" from the forecast's hours, so
// ten minutes is also how old its temperature can be.
// next.config.ts lets any site frame /embed/* (everywhere else refuses to be framed).

export const maxDuration = 60;

export async function GET(request: Request) {
  const options = readEmbedOptions(new URL(request.url).searchParams);
  if (typeof options === "string") {
    return new Response(options, { status: 400, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=300", "Content-Security-Policy": EMBED_POLICY } });
  }
  const { place } = options;
  let data = null;
  try {
    // The 64 districts are fetched together, for the dashboard; other places one by one.
    data = place.kind === "district" ? (await getClimate()).districts.find((d) => d.key === place.id) ?? null : (await getPlaceClimate(place)).data;
  } catch {
    data = null; // the box says so, and looks again in a minute
  }
  return new Response(embedHtml(data, options), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": EMBED_POLICY,
      "Cache-Control": data ? "public, max-age=300, s-maxage=600, stale-while-revalidate=600" : "public, max-age=30, s-maxage=60",
    },
  });
}
