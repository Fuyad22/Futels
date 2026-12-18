import "server-only";
import { headers } from "next/headers";
import type { CurrentUser } from "@/lib/auth/session";
import { readAuthorize, type AuthorizeRequest } from "./oauth";
import { findClient, type OAuthClient } from "./oauth-store";
import { keysForEmails, type ApiKey } from "./store";

// Shared by the consent page (app/oauth/authorize) and its action: the request is checked the same way both times.

/** This site's origin as the browser sees it (www.futels.com on the live site). */
export async function requestOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "www.futels.com";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}

export const usable = (key: ApiKey) => key.active && (!key.paidUntil || key.paidUntil.getTime() > Date.now());

export type ConsentCheck =
  | { kind: "show"; message: string }
  | { kind: "send"; url: string }
  | { kind: "ok"; request: AuthorizeRequest; client: OAuthClient; keys: ApiKey[]; origin: string };

export async function checkConsent(query: Record<string, string | undefined>, user: CurrentUser): Promise<ConsentCheck> {
  const origin = await requestOrigin();
  const client = query.client_id ? await findClient(query.client_id) : null;
  const read = readAuthorize(query, client, origin);
  if ("show" in read) return { kind: "show", message: read.show };
  if ("send" in read) return { kind: "send", url: read.send };
  const keys = (await keysForEmails(user.verifiedEmails)).filter(usable);
  return { kind: "ok", request: read.ok, client: client!, keys, origin };
}
