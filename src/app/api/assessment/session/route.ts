import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/db/store';
import { isStoreUnavailable } from '@/lib/db/redis';

export async function GET(request: NextRequest) {
  const sessionId = request.nextUrl.searchParams.get('sessionId');
  if (!sessionId) {
    return NextResponse.json({ error: 'sessionId required' }, { status: 400 });
  }

  try {
    const session = await getSession(sessionId);
    if (!session) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }
    return NextResponse.json({ session });
  } catch (err: unknown) {
    console.error('[GET /api/assessment/session]', err);
    const down = isStoreUnavailable(err);
    return NextResponse.json(
      {
        error: down
          ? 'The diagnostic is offline for a short time. Please try again in a few minutes.'
          : 'Could not load this session.',
        code: down ? 'store_unavailable' : 'session_error',
      },
      { status: down ? 503 : 500 }
    );
  }
}
