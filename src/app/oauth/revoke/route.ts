import { NextResponse, type NextRequest } from "next/server";
import { CORS, preflight } from "@/lib/api/guard";
import { sameSecret } from "@/lib/api/oauth";
import { clientCredentials, oauthError, readForm } from "@/lib/api/oauth-http";
import { findClient, revokeToken } from "@/lib/api/oauth-store";

// RFC 7009: an app signs out. Always answers 200 (even for an unknown token), as the RFC asks.
export async function POST(request: NextRequest) {
  const form = await readForm(request);
  if (!form) return oauthError("invalid_request", "Send the request as a form.");
  const { id, secret } = clientCredentials(request, form);
  const client = id ? await findClient(id) : null;
  if (!client || (client.authMethod !== "none" && (!secret || !client.secretHash || !sameSecret(secret, client.secretHash)))) {
    return oauthError("invalid_client", "Unknown client or wrong secret.", 401);
  }
  if (form.token) await revokeToken(form.token, client.id).catch(() => {});
  return new NextResponse(null, { status: 200, headers: { ...CORS, "Cache-Control": "no-store" } });
}

export const OPTIONS = preflight;
