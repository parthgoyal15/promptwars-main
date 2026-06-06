/**
 * @module rateLimit
 * In-memory IP-based rate limiter.
 * Limits each client to MAX_REQUESTS per WINDOW_MS to prevent API abuse.
 * The store resets on server restart — swap for a Redis store in production.
 */

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

/** In-memory store — resets on server restart (sufficient for a stateless edge deployment). */
const store = new Map<string, RateLimitEntry>();

const WINDOW_MS = 60_000; // 1 minute
const MAX_REQUESTS = 10;

export interface RateLimitResult {
  allowed: boolean;
  retryAfter?: number;
}

/**
 * Checks whether the given IP address is within the allowed request budget.
 * Increments the counter on each call; resets after the window expires.
 */
export function checkRateLimit(ip: string): RateLimitResult {
  const now = Date.now();
  const entry = store.get(ip);

  if (!entry || now > entry.resetAt) {
    store.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true };
  }

  if (entry.count >= MAX_REQUESTS) {
    return { allowed: false, retryAfter: Math.ceil((entry.resetAt - now) / 1000) };
  }

  entry.count += 1;
  return { allowed: true };
}

/** Exposed for testing — clears all entries from the store. */
export function resetStore(): void {
  store.clear();
}
