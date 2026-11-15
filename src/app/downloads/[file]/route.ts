import { auth } from "@clerk/nextjs/server";
import { serveApk } from "@/lib/apk";

export const dynamic = "force-dynamic";

// Downloading an Android app from the website needs a Futels login. Signed-out visitors are sent to /login and
// come back here afterwards, so the download then starts by itself.
export async function GET(request: Request, ctx: RouteContext<"/downloads/[file]">) {
  const { userId, redirectToSignIn } = await auth();
  if (!userId) return redirectToSignIn({ returnBackUrl: request.url });
  const { file } = await ctx.params;
  return serveApk(file, "private, no-store");
}
