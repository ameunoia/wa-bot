import { getConnInfo } from '@hono/node-server/conninfo';
import type { Context, MiddlewareHandler } from 'hono';

type Bucket = { count: number; resetAt: number };

/**
 * Rate limit in-memory (fixed window) per IP. Cukup untuk satu proses MVP;
 * ganti ke Redis kalau nanti jalan multi-instance.
 */
export function rateLimit(options: { limit?: number; windowMs?: number } = {}): MiddlewareHandler {
  const limit = options.limit ?? 60;
  const windowMs = options.windowMs ?? 60_000;
  const buckets = new Map<string, Bucket>();

  const sweeper = setInterval(() => {
    const now = Date.now();
    for (const [ip, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(ip);
    }
  }, windowMs);
  sweeper.unref();

  return async (c, next) => {
    const ip = clientIp(c);
    const now = Date.now();
    const bucket = buckets.get(ip);

    if (!bucket || bucket.resetAt <= now) {
      buckets.set(ip, { count: 1, resetAt: now + windowMs });
    } else {
      bucket.count += 1;
      if (bucket.count > limit) {
        const retryAfter = Math.ceil((bucket.resetAt - now) / 1000);
        c.header('Retry-After', String(retryAfter));
        return c.json({ success: false, error: 'Terlalu banyak request, coba lagi nanti' }, 429);
      }
    }

    await next();
  };
}

function clientIp(c: Context): string {
  try {
    return getConnInfo(c).remote.address ?? 'unknown';
  } catch {
    // app.request() (test) tidak punya socket Node.
    return 'unknown';
  }
}
