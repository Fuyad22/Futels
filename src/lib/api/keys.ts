import { createHash, randomBytes } from "node:crypto";

// API keys look like "ftl_live_" + 32 random letters and digits (about 190 bits). Only a SHA-256 of the key is
// stored, so a copy of the database can't be used to call the API; the first 13 characters are kept to tell keys
// apart on the admin page.

const ALPHABET = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
export const KEY_PREFIX = "ftl_live_";
const KEY_PATTERN = /^ftl_live_[A-Za-z0-9]{32}$/;

export function newApiKey(): string {
  // 62 doesn't divide 256, so bytes of 248 and above are skipped to keep every character equally likely.
  let out = "";
  while (out.length < 32) {
    for (const byte of randomBytes(48)) {
      if (byte < 248 && out.length < 32) out += ALPHABET[byte % 62];
    }
  }
  return KEY_PREFIX + out;
}

export const looksLikeKey = (key: string) => KEY_PATTERN.test(key);
export const hashKey = (key: string) => createHash("sha256").update(key).digest("hex");
/** "ftl_live_AbCd…": enough to recognise a key, not to use it. */
export const shownPart = (key: string) => `${key.slice(0, KEY_PREFIX.length + 4)}…`;

/** The key from "Authorization: Bearer <key>" or "X-API-Key: <key>", or null. */
export function keyFromHeaders(headers: Headers): string | null {
  const auth = headers.get("authorization");
  const bearer = auth?.match(/^Bearer\s+(\S+)$/i)?.[1];
  const key = (bearer ?? headers.get("x-api-key") ?? "").trim();
  return key || null;
}
