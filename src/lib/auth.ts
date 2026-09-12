export const SESSION_COOKIE = "futels_session";
const SESSION_DAYS = 30;

function getSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET is not set.");
  return secret;
}

async function hmac(message: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function createSessionToken(): Promise<{ token: string; maxAgeSeconds: number }> {
  const maxAgeSeconds = SESSION_DAYS * 24 * 60 * 60;
  const expires = Date.now() + maxAgeSeconds * 1000;
  const signature = await hmac(String(expires), getSecret());
  return { token: `${expires}.${signature}`, maxAgeSeconds };
}

export async function isValidSessionToken(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const [expires, signature] = token.split(".");
  if (!expires || !signature) return false;
  if (Number(expires) < Date.now()) return false;
  const expected = await hmac(expires, getSecret());
  return expected === signature;
}
