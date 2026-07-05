// Minimal D1-backed fixed-window rate limiter.
//
// Used to throttle the public engagement-gate verify endpoint, which is
// unauthenticated by design but has DB write side effects (createDelivery).
// A fixed window keeps the logic cheap: one UPSERT + one read per attempt,
// no background cleanup required (stale rows are harmless and can be pruned
// out-of-band by window_start).

export interface RateLimitResult {
  allowed: boolean;
  count: number;
  limit: number;
}

/**
 * Record an attempt for (gateId, key) and report whether it is within the
 * allowed budget for the current window.
 *
 * @param windowSeconds size of the fixed window (default 60s)
 * @param limit         max attempts allowed per window (default 20)
 */
export async function checkVerifyRateLimit(
  db: D1Database,
  gateId: string,
  key: string,
  limit = 20,
  windowSeconds = 60,
): Promise<RateLimitResult> {
  const windowStart = Math.floor(Date.now() / 1000 / windowSeconds) * windowSeconds;

  try {
    await db
      .prepare(
        `INSERT INTO verify_rate_limit (gate_id, rl_key, window_start, count)
         VALUES (?, ?, ?, 1)
         ON CONFLICT (gate_id, rl_key, window_start)
         DO UPDATE SET count = count + 1`,
      )
      .bind(gateId, key, windowStart)
      .run();

    const row = await db
      .prepare(
        'SELECT count FROM verify_rate_limit WHERE gate_id = ? AND rl_key = ? AND window_start = ?',
      )
      .bind(gateId, key, windowStart)
      .first<{ count: number }>();

    const count = row?.count ?? 1;
    return { allowed: count <= limit, count, limit };
  } catch {
    // Fail open: never let a rate-limiter fault break the legitimate verify
    // flow. The abuse surface here is limited (no auth bypass, only write
    // amplification), so availability is preferred over strict enforcement.
    return { allowed: true, count: 0, limit };
  }
}

/**
 * Derive a stable rate-limit key for a verify request. Prefer the resolved
 * x_user_id when available (harder to rotate than an IP), otherwise fall back
 * to the client IP from Cloudflare's CF-Connecting-IP header.
 */
export function verifyRateLimitKey(ip: string | undefined, xUserId?: string): string {
  if (xUserId) return `user:${xUserId}`;
  return `ip:${ip ?? 'unknown'}`;
}
