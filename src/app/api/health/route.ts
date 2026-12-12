// =============================================================================
// GET /api/health
// =============================================================================
// One URL that says whether the diagnostic can actually take a session.
// Returns 200 when the data store answers and 503 when it does not, so an
// uptime monitor or a scheduled check can alert on status code alone.
// =============================================================================

import { NextResponse } from 'next/server';
import { touchStore } from '@/lib/db/redis';
import { MODEL } from '@/lib/ai/model';

export const dynamic = 'force-dynamic';
export const maxDuration = 15;

export async function GET() {
  const store = await touchStore();
  return NextResponse.json(
    {
      ok: store.ok,
      store,
      ai: { configured: Boolean(process.env.ANTHROPIC_API_KEY), model: MODEL },
      checkedAt: new Date().toISOString(),
    },
    { status: store.ok ? 200 : 503, headers: { 'Cache-Control': 'no-store' } }
  );
}
