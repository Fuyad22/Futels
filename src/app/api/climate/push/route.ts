import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { welcomeMessage } from "@/lib/climate/alerts";
import { DISTRICTS } from "@/lib/climate/districts";
import { isPushEndpoint, sendPush, vapidPublicKey } from "@/lib/climate/push";
import { removeClimatePush, saveClimatePush } from "@/lib/climate/push-store";
import { isDatabaseConfigured } from "@/lib/mongodb";
import { isRateLimited } from "@/lib/rate-limit";

// Futels Climate's warning notifications: GET gives the browser the public key it needs to subscribe (or 503 while
// the feature is off), POST saves a browser's subscription with its district (and sends a "notifications are on"
// notification, which also proves the subscription works), DELETE forgets one.

const noStore = { "Cache-Control": "no-store" };
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: noStore });

const KEYS = DISTRICTS.map((d) => d.key) as [string, ...string[]];
const b64url = z.string().min(16).max(200).regex(/^[A-Za-z0-9_-]+=*$/);
const Subscription = z.object({
  endpoint: z.string().max(1000).refine(isPushEndpoint),
  keys: z.object({ p256dh: b64url, auth: b64url }),
});
const Save = z.object({ subscription: Subscription, district: z.enum(KEYS), lang: z.enum(["en", "bn"]) });
const Remove = z.object({ endpoint: z.string().max(1000) });

const enabled = () => isDatabaseConfigured() && vapidPublicKey() !== null;

/** Only this site's own pages may call it (a browser always sends Origin on POST and DELETE). */
function fromThisSite(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  return origin !== null && origin === request.nextUrl.origin;
}

function ip(request: NextRequest): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0].trim() || request.headers.get("x-real-ip") || "unknown";
}

async function body(request: NextRequest): Promise<unknown> {
  const text = await request.text();
  if (text.length > 4000) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export async function GET() {
  const key = enabled() ? vapidPublicKey() : null;
  return key ? json({ publicKey: key }) : json({ error: "Notifications aren't available yet" }, 503);
}

export async function POST(request: NextRequest) {
  if (!enabled()) return json({ error: "Notifications aren't available yet" }, 503);
  if (!fromThisSite(request)) return json({ error: "Not allowed" }, 403);
  if (isRateLimited(`climate-push:${ip(request)}`, 10, 10 * 60_000)) return json({ error: "Too many tries. Please wait a few minutes." }, 429);
  const parsed = Save.safeParse(await body(request));
  if (!parsed.success) return json({ error: "Invalid request" }, 400);
  const { subscription, district, lang } = parsed.data;

  const welcome = welcomeMessage(district, lang);
  const sent = await sendPush(subscription, {
    ...welcome,
    url: lang === "bn" ? "/futels-climate" : "/en/futels-climate",
    tag: "futels-climate-welcome",
  });
  if (sent === "gone") return json({ error: "This browser's notification address doesn't work" }, 400);
  try {
    await saveClimatePush(subscription, district, lang);
  } catch {
    return json({ error: "Couldn't save. Please try again." }, 503);
  }
  return json({ ok: true });
}

export async function DELETE(request: NextRequest) {
  if (!isDatabaseConfigured()) return json({ ok: true });
  if (!fromThisSite(request)) return json({ error: "Not allowed" }, 403);
  if (isRateLimited(`climate-push:${ip(request)}`, 10, 10 * 60_000)) return json({ error: "Too many tries. Please wait a few minutes." }, 429);
  const parsed = Remove.safeParse(await body(request));
  if (!parsed.success) return json({ error: "Invalid request" }, 400);
  try {
    await removeClimatePush(parsed.data.endpoint);
  } catch {
    return json({ error: "Couldn't turn off. Please try again." }, 503);
  }
  return json({ ok: true });
}
