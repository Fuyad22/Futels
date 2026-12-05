import "server-only";
import webpush from "web-push";

// Sending Futels Climate's browser notifications (Web Push with VAPID keys). The keys come from the environment:
// VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY (make them with `npx web-push generate-vapid-keys`), and optionally
// VAPID_SUBJECT (a mailto: or https: contact for the push services). Without them the feature stays off.

export type PushSubscriptionJSON = { endpoint: string; keys: { p256dh: string; auth: string } };

export function vapidPublicKey(): string | null {
  return process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY ? process.env.VAPID_PUBLIC_KEY : null;
}

let configured = false;
function configure(): boolean {
  if (configured) return true;
  const pub = process.env.VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return false;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:support@futels.tech", pub, priv);
  configured = true;
  return true;
}

// The server sends a request to whatever address the browser gave as its "endpoint", so only the real push
// services are accepted: never an address inside our network or anyone else's server.
const PUSH_HOSTS = [
  "fcm.googleapis.com", // Chrome, Edge on Android, Samsung Internet, Opera
  "updates.push.services.mozilla.com", // Firefox
  "push.services.mozilla.com",
  ".notify.windows.com", // Edge on Windows
  ".push.apple.com", // Safari (macOS, and iPhone home-screen apps)
];

export function isPushEndpoint(endpoint: string): boolean {
  if (endpoint.length > 1000) return false;
  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" || url.port || url.username || url.password) return false;
  const host = url.hostname.toLowerCase();
  return PUSH_HOSTS.some((h) => (h.startsWith(".") ? host.endsWith(h) && host.length > h.length : host === h));
}

/** "ok", "gone" (the browser unsubscribed or the person turned notifications off: forget it) or "failed". */
export async function sendPush(
  subscription: PushSubscriptionJSON,
  message: { title: string; body: string; url: string; tag: string },
): Promise<"ok" | "gone" | "failed"> {
  if (!configure() || !isPushEndpoint(subscription.endpoint)) return "failed";
  try {
    await webpush.sendNotification(subscription, JSON.stringify(message), { TTL: 12 * 3600, urgency: "normal", timeout: 10_000 });
    return "ok";
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode;
    return status === 404 || status === 410 ? "gone" : "failed";
  }
}
