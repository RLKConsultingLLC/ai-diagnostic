// =============================================================================
// RLK AI Diagnostic. Per-visitor rate limits for the endpoints that cost money
// =============================================================================
// The diagnostic is public and free, and several routes call Claude. Without a
// ceiling, one script could run up the bill or eat the shared database quota.
// Limits are per IP address in fixed windows, set well above what a real
// visitor (or a whole office behind one address) would ever need.
//
// The limiter fails open: if the store is unreachable the request goes
// through, because a storage hiccup should never lock a prospect out.
// =============================================================================

import { NextRequest, NextResponse } from 'next/server';
import { getRedis, storeMode } from '@/lib/db/redis';

export function clientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  return (
    request.headers.get('x-real-ip')?.trim() ||
    forwarded?.split(',')[0]?.trim() ||
    'unknown'
  );
}

/**
 * Returns a 429 response when the caller is over the limit, otherwise null.
 * Usage: `const limited = await rateLimit(request, 'insight', 120, 3600); if (limited) return limited;`
 */
export async function rateLimit(
  request: NextRequest,
  name: string,
  limit: number,
  windowSeconds: number
): Promise<NextResponse | null> {
  // Local development uses the file store and has no need for limits.
  if (storeMode() === 'file') return null;

  const bucket = Math.floor(Date.now() / 1000 / windowSeconds);
  const key = `rl:${name}:${clientIp(request)}:${bucket}`;
  try {
    const kv = getRedis();
    const count = await kv.incr(key);
    if (count === 1) await kv.expire(key, windowSeconds * 2);
    if (count > limit) {
      const retryAfter = windowSeconds - (Math.floor(Date.now() / 1000) % windowSeconds);
      return NextResponse.json(
        {
          error: 'That is a lot of requests in a short time. Please wait a few minutes and try again.',
          code: 'rate_limited',
        },
        { status: 429, headers: { 'Retry-After': String(retryAfter) } }
      );
    }
  } catch (err) {
    console.error(`[rate-limit:${name}] store error, allowing request`, err);
  }
  return null;
}
