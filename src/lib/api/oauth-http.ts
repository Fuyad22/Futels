import "server-only";
import { NextResponse } from "next/server";
import { CORS } from "./guard";

// Answers for the OAuth endpoints (app/oauth/*, app/.well-known/*): JSON, never cached, readable from any site.

export const oauthJson = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  NextResponse.json(body, { status, headers: { ...CORS, "Cache-Control": "no-store", Pragma: "no-cache", ...extra } });

export const oauthError = (error: string, description: string, status = 400, extra: Record<string, string> = {}) =>
  oauthJson({ error, error_description: description }, status, extra);

export const metadataJson = (body: unknown) => NextResponse.json(body, { headers: { ...CORS, "Cache-Control": "public, max-age=3600" } });

/** A form (application/x-www-form-urlencoded) or JSON body, as plain strings. */
export async function readForm(request: Request): Promise<Record<string, string> | null> {
  const raw = await request.text();
  if (raw.length > 8000) return null;
  const type = request.headers.get("content-type") ?? "";
  try {
    if (type.includes("application/json")) {
      const data = JSON.parse(raw) as Record<string, unknown>;
      return Object.fromEntries(Object.entries(data).filter(([, v]) => typeof v === "string")) as Record<string, string>;
    }
    return Object.fromEntries(new URLSearchParams(raw));
  } catch {
    return null;
  }
}

/** client_id and client_secret from "Authorization: Basic …" or the body. */
export function clientCredentials(request: Request, form: Record<string, string>): { id?: string; secret?: string; basic: boolean } {
  const header = request.headers.get("authorization") ?? "";
  const basic = header.match(/^Basic\s+(\S+)$/i)?.[1];
  if (basic) {
    const [id, secret] = Buffer.from(basic, "base64").toString("utf8").split(":").map((part) => decodeURIComponent(part ?? ""));
    return { id, secret, basic: true };
  }
  return { id: form.client_id, secret: form.client_secret, basic: false };
}
