import "server-only";
import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/mongodb";
import { isRateLimited } from "@/lib/rate-limit";
import { hashKey, keyFromHeaders, looksLikeKey } from "./keys";
import { planOf, resetsAt, usageDay, type Plan } from "./plans";
import { isOAuthToken } from "./oauth";
import { keyIdForAccess } from "./oauth-store";
import { addUsage, findKeyByHash, findKeyById, returnUsage, type ApiKey } from "./store";

// Every paid API call goes through here: checks the key, counts the units, and answers with the limit headers.
// Keys are paid only; a missing, wrong, stopped or expired key gets 401/403 with a short reason a developer can act on.

/** Any website may call the API from a browser: it is the key that is checked, and no cookies are used. */
export const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Authorization, X-API-Key, Content-Type, Mcp-Session-Id, Mcp-Protocol-Version",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Expose-Headers": "X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset, Retry-After, WWW-Authenticate",
} as const;

const DOCS = "https://www.futels.com/developers/docs#errors";

export type ApiError = { status: number; code: string; message: string };

export function errorResponse({ status, code, message }: ApiError, extra: Record<string, string> = {}) {
  return NextResponse.json({ error: { code, message, docs: DOCS } }, { status, headers: { ...CORS, "Cache-Control": "no-store", ...extra } });
}

// Recently seen keys, per server instance, so most calls don't read the key from the database.
const seen = new Map<string, { key: ApiKey | null; until: number }>();
const SEEN_MS = 60_000;

async function lookUp(hash: string, oauth: string | null): Promise<ApiKey | null> {
  const hit = seen.get(hash);
  if (hit && hit.until > Date.now()) return hit.key;
  let key: ApiKey | null;
  if (oauth) {
    // An AI app's sign-in token acts for the API key the person picked when allowing it (lib/api/oauth.ts).
    const keyId = await keyIdForAccess(oauth);
    key = keyId ? await findKeyById(keyId) : null;
  } else {
    key = await findKeyByHash(hash);
  }
  seen.set(hash, { key, until: Date.now() + SEEN_MS });
  if (seen.size > 2000) seen.delete(seen.keys().next().value as string);
  return key;
}

export type Allowed = { key: ApiKey; plan: Plan; headers: Record<string, string> };

/** Who is calling: the key (or the key an AI app's sign-in token acts for) if it may be used now, without counting anything. */
export async function identify(headers: Headers): Promise<{ key: ApiKey; plan: Plan } | { error: ApiError }> {
  const raw = keyFromHeaders(headers);
  if (!raw) return { error: { status: 401, code: "missing_key", message: "Send your API key as 'Authorization: Bearer ftl_live_…'. Keys come with a paid plan." } };
  const oauth = isOAuthToken(raw) ? raw : null;
  if (!oauth && !looksLikeKey(raw)) return { error: { status: 401, code: "invalid_key", message: "That isn't a Futels API key. Keys start with ftl_live_ and have 32 letters and digits after it." } };
  if (!isDatabaseConfigured()) return { error: { status: 503, code: "unavailable", message: "The API is not available right now. Please try again shortly." } };

  let key: ApiKey | null;
  try {
    key = await lookUp(hashKey(raw), oauth);
  } catch {
    return { error: { status: 503, code: "unavailable", message: "The API is not available right now. Please try again shortly." } };
  }
  if (!key) {
    return oauth
      ? { error: { status: 401, code: "invalid_token", message: "This sign-in has expired or was ended. Connect Futels again." } }
      : { error: { status: 401, code: "invalid_key", message: "This API key doesn't exist. Check it was copied in full." } };
  }
  if (!key.active) return { error: { status: 403, code: "key_disabled", message: "This API key has been turned off. Contact Futels to turn it back on." } };
  if (key.paidUntil && key.paidUntil.getTime() < Date.now()) {
    return { error: { status: 403, code: "plan_expired", message: "The paid period for this key has ended. Renew the plan to keep using it." } };
  }
  const plan = planOf(key.plan);
  if (!plan) return { error: { status: 403, code: "key_disabled", message: "This key has no plan. Contact Futels." } };
  return { key, plan };
}

/** Checks the key (or an AI app's sign-in token) and spends `units`. Returns the key and headers to send, or an error answer to send instead. */
export async function guard(headers: Headers, units: number): Promise<Allowed | { error: ApiError; headers?: Record<string, string> }> {
  const who = await identify(headers);
  if ("error" in who) return who;
  const { key, plan } = who;

  if (isRateLimited(`api-burst:${key.id}`, plan.perSecond, 1000)) {
    return { error: { status: 429, code: "too_fast", message: `Your plan allows ${plan.perSecond} calls a second. Slow down a little and try again.` }, headers: { "Retry-After": "1" } };
  }

  const day = usageDay();
  const reset = String(resetsAt());
  let used: number;
  try {
    used = await addUsage(key.id, day, units);
  } catch {
    return { error: { status: 503, code: "unavailable", message: "The API is not available right now. Please try again shortly." } };
  }
  if (used > plan.daily) {
    await returnUsage(key.id, day, units).catch(() => {});
    const limit = { "X-RateLimit-Limit": String(plan.daily), "X-RateLimit-Remaining": "0", "X-RateLimit-Reset": reset, "Retry-After": String(Math.max(1, Number(reset) - Math.floor(Date.now() / 1000))) };
    return { error: { status: 429, code: "daily_limit", message: `Today's ${plan.daily.toLocaleString("en")} units are used up. The count starts again at midnight Bangladesh time, or move to a bigger plan.` }, headers: limit };
  }
  return {
    key,
    plan,
    headers: { "X-RateLimit-Limit": String(plan.daily), "X-RateLimit-Remaining": String(Math.max(0, plan.daily - used)), "X-RateLimit-Reset": reset },
  };
}

/** For route handlers: runs `work` when the key is good, and turns the result (or a thrown ApiError) into an answer. */
export async function paid(request: Request, units: number, work: (allowed: Allowed) => Promise<unknown>) {
  const allowed = await guard(request.headers, units);
  if ("error" in allowed) return errorResponse(allowed.error, allowed.headers);
  try {
    const body = await work(allowed);
    return NextResponse.json(body, { headers: { ...CORS, ...allowed.headers, "Cache-Control": "private, no-store" } });
  } catch (error) {
    // A call that failed (bad input, or a source that didn't answer) costs nothing.
    await returnUsage(allowed.key.id, usageDay(), units).catch(() => {});
    if (isApiError(error)) return errorResponse(error, allowed.headers);
    console.error("[api] failed", request.url, error);
    return errorResponse({ status: 502, code: "upstream_failed", message: "Something went wrong getting that answer. Please try again." }, allowed.headers);
  }
}

export const apiError = (status: number, code: string, message: string): ApiError & Error => Object.assign(new Error(message), { status, code, message });
export const isApiError = (error: unknown): error is ApiError =>
  error instanceof Error && typeof (error as Partial<ApiError>).status === "number" && typeof (error as Partial<ApiError>).code === "string";

export const preflight = () => new NextResponse(null, { status: 204, headers: { ...CORS, "Access-Control-Max-Age": "86400" } });
