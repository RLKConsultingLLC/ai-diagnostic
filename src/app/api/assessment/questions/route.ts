// =============================================================================
// GET /api/assessment/questions
// =============================================================================
// Returns the served question set for a track, tailored with industry
// examples, benchmark facts, and the don't-know option. Accepts:
//   industry  industry slug (defaults to consulting_services examples off)
//   maturity  AIMaturity value from the sorting question; chooses the track
// =============================================================================

import { NextRequest, NextResponse } from 'next/server';
import type { AIMaturity, Industry } from '@/types/diagnostic';
import { getQuestionsForSession } from '@/lib/diagnostic/question-router';

export async function GET(request: NextRequest) {
  const industry =
    (request.nextUrl.searchParams.get('industry') as Industry | null) ??
    ('consulting_services' as Industry);
  const maturity = request.nextUrl.searchParams.get('maturity') as AIMaturity | null;

  const { track, questions } = getQuestionsForSession(industry, maturity ?? undefined);
  return NextResponse.json({ track, questions });
}
