import type { NextRequest } from "next/server";
import { preflight } from "@/lib/api/guard";
import { resourceMetadata } from "@/lib/api/oauth";
import { metadataJson } from "@/lib/api/oauth-http";

// RFC 9728: tells AI apps that /api/mcp is signed into through this site's OAuth server (lib/api/oauth.ts).
// Served at /.well-known/oauth-protected-resource and /.well-known/oauth-protected-resource/api/mcp.
export function GET(request: NextRequest) {
  return metadataJson(resourceMetadata(request.nextUrl.origin));
}

export const OPTIONS = preflight;
