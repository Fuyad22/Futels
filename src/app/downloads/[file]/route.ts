import { auth } from "@clerk/nextjs/server";
import { serveApk } from "@/lib/apk";

export const dynamic = "force-dynamic";

// Downloading an Android app from the website needs a Futels login. Signed-out visitors are sent to /login and
// come back here afterwards, so the download then starts by itself.
export async function GET(request: Request, ctx: RouteContext<"/downloads/[file]">) {
  // Next's page router asks for pages with an "rsc" header. A file is not a page: answer at once, so the browser
  // falls back to a normal download instead of pulling the whole file in the background.
  if (request.headers.has("rsc")) return new Response("Not a page", { status: 400 });
  // Without Clerk's keys (the automatic tests on GitHub) there is no login to check: send them to /login, like
  // a signed-out visitor, instead of failing. The live site has the keys.
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) return Response.redirect(new URL("/login", request.url), 307);
  const { userId, redirectToSignIn } = await auth();
  if (!userId) return redirectToSignIn({ returnBackUrl: request.url });
  const { file } = await ctx.params;
  return serveApk(file, "private, no-store");
}
