import "server-only";

const buckets = new Map<string, { count: number; resetAt: number }>();

/**
 * In-memory sliding-window rate limit. Resets on server restart and isn't
 * shared across serverless instances — a real backstop against casual
 * brute-forcing and abuse, not a substitute for a shared store (Redis/
 * Upstash) if this ever needs to hold up under real attack traffic.
 */
export function isRateLimited(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }

  bucket.count += 1;
  return bucket.count > limit;
}
