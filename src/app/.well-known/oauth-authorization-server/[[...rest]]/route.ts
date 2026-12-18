import type { NextRequest } from "next/server";
import { preflight } from "@/lib/api/guard";
import { serverMetadata } from "@/lib/api/oauth";
import { metadataJson } from "@/lib/api/oauth-http";

// RFC 8414: where AI apps register, send people to sign in, and get tokens (lib/api/oauth.ts). Some apps add the
// resource's path after the name (/.well-known/oauth-authorization-server/api/mcp), so that is answered too.
export function GET(request: NextRequest) {
  return metadataJson(serverMetadata(request.nextUrl.origin));
}

export const OPTIONS = preflight;
