/**
 * In-memory sliding-window rate limiter.
 *
 * Scope: a single server instance (per process). This is adequate for the
 * demo/portfolio deployment target (one Node server); horizontally scaled
 * deployments should back this with a shared store (e.g. Redis) — see
 * docs/security.md, "Known limitations".
 */

interface Window {
  hits: number[];
}

const buckets = new Map<string, Window>();

// Periodically drop stale buckets so the map does not grow unbounded.
const CLEANUP_INTERVAL_MS = 5 * 60_000;
let lastCleanup = Date.now();

function maybeCleanup(now: number): void {
  if (now - lastCleanup < CLEANUP_INTERVAL_MS) return;
  lastCleanup = now;
  for (const [key, window] of buckets) {
    if (window.hits.length === 0 || now - window.hits[window.hits.length - 1] > 10 * 60_000) {
      buckets.delete(key);
    }
  }
}

export interface RateLimitResult {
  allowed: boolean;
  /** Seconds until the next request would be allowed (for Retry-After). */
  retryAfterSeconds: number;
  remaining: number;
}

export function checkRateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  maybeCleanup(now);

  const window = buckets.get(key) ?? { hits: [] };
  window.hits = window.hits.filter((t) => now - t < windowMs);

  if (window.hits.length >= limit) {
    const oldest = window.hits[0];
    buckets.set(key, window);
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((oldest + windowMs - now) / 1000)),
      remaining: 0,
    };
  }

  window.hits.push(now);
  buckets.set(key, window);
  return {
    allowed: true,
    retryAfterSeconds: 0,
    remaining: Math.max(limit - window.hits.length, 0),
  };
}

/** Test helper: clears all buckets. */
export function resetRateLimiter(): void {
  buckets.clear();
}
