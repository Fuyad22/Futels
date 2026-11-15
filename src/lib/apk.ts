import "server-only";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { join } from "node:path";
import { Readable } from "node:stream";

// The Android app files live in /apk (not in public/, so they cannot be fetched by address alone). Two routes
// serve them: /downloads/<file> (needs a Futels login; every button and link on the website uses it) and
// /updates/<file> (no login: only the apps' own "Update" button uses it, through the address written in
// public/downloads/apps.json, because an installed app has no way to log in).
const APK_NAME = /^[A-Za-z0-9._-]+\.apk$/;

export async function serveApk(name: string, cache: string): Promise<Response> {
  if (!APK_NAME.test(name)) return new Response("Not found", { status: 404 });
  const path = join(process.cwd(), "apk", name);
  let size: number;
  try {
    size = (await stat(path)).size;
  } catch {
    return new Response("Not found", { status: 404 });
  }
  const body = Readable.toWeb(createReadStream(path)) as ReadableStream;
  return new Response(body, {
    headers: {
      "Content-Type": "application/vnd.android.package-archive",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Content-Length": String(size),
      "Cache-Control": cache,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
