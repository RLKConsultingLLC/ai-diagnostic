// =============================================================================
// GET /api/cron/keepalive
// =============================================================================
// Runs once a day from vercel.json. It writes one heartbeat key so the store
// always shows recent activity. Upstash removes free databases after 14 days
// of silence, and that is what took the diagnostic down in October 2026.
// When CRON_SECRET is set, Vercel sends it as a bearer token and we require it.
// =============================================================================

import { NextRequest, NextResponse } from 'next/server';
import { touchStore } from '@/lib/db/redis';

export const dynamic = 'force-dynamic';
export const maxDuration = 15;

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const store = await touchStore();
  if (!store.ok) console.error('[cron/keepalive] store unreachable', store);
  return NextResponse.json({ ok: store.ok, store }, { status: store.ok ? 200 : 503 });
}
