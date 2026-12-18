import { getClimate } from "@/lib/climate/cache";
import { embedHtml, readEmbedOptions } from "@/lib/climate/embed";

// The Futels Climate weather box for other websites (lib/climate/embed.ts). Free: it shows "Futels Climate" with a
// link back. Each address (district + options) is one small page Vercel's CDN keeps for 30 minutes, and the options
// are checked strictly so there are only a few thousand possible addresses.
// next.config.ts lets any site frame /embed/* (everywhere else refuses to be framed).

export const maxDuration = 60;

const POLICY = "default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors *";

export async function GET(request: Request) {
  const options = readEmbedOptions(new URL(request.url).searchParams);
  if (typeof options === "string") {
    return new Response(options, { status: 400, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=300", "Content-Security-Policy": POLICY } });
  }
  let district = null;
  try {
    district = (await getClimate()).districts.find((d) => d.key === options.district) ?? null;
  } catch {
    district = null;
  }
  return new Response(embedHtml(district, options), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": POLICY,
      "Cache-Control": district ? "public, max-age=600, s-maxage=1800, stale-while-revalidate=1800" : "public, max-age=60, s-maxage=120",
    },
  });
}
