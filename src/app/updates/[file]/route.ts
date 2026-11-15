import { serveApk } from "@/lib/apk";

export const dynamic = "force-dynamic";

// For the apps' own Update button only (see src/lib/apk.ts): the address is listed in /downloads/apps.json.
// It is not linked anywhere on the website; the website's download buttons all use /downloads, which needs a login.
export async function GET(_request: Request, ctx: RouteContext<"/updates/[file]">) {
  const { file } = await ctx.params;
  return serveApk(file, "public, max-age=0, must-revalidate");
}
