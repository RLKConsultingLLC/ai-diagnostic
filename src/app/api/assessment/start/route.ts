// =============================================================================
// POST /api/assessment/start
// =============================================================================
// Creates a new AssessmentSession and returns it alongside the question list.
// =============================================================================

import { NextRequest, NextResponse } from 'next/server';
import { rateLimit } from '@/lib/security/rate-limit';
import { createSession, updateSession } from '@/lib/db/store';
import { isStoreUnavailable } from '@/lib/db/redis';
import { getQuestionsForSession } from '@/lib/diagnostic/question-router';
import { startBackgroundResearch } from '@/lib/research/engine';
import { validateCompanyProfile } from '@/lib/validation/intake';
import type { CompanyProfile } from '@/types/diagnostic';
import { sendDiagnosticStartedNotification } from '@/lib/email/sender';
import { formatIndustryName } from '@/lib/diagnostic/economic';

export async function POST(request: NextRequest) {
  const limited = await rateLimit(request, 'start', 20, 3600);
  if (limited) return limited;

  try {
    const body = await request.json();
    const profile = body as CompanyProfile;

    // Validate profile using shared validator
    const validation = validateCompanyProfile(profile);
    if (!validation.valid) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.errors },
        { status: 400 }
      );
    }

    const session = await createSession(profile);

    // Route to the track chosen by the sorting question and persist it.
    const { track, questions } = getQuestionsForSession(
      profile.industry,
      profile.aiMaturity
    );
    await updateSession(session.id, { track });
    session.track = track;

    // Kick off background research immediately. runs while customer answers questions
    // This searches SEC filings, news, press releases, leadership interviews, etc.
    // and uses Claude to synthesize a deep company intelligence profile
    startBackgroundResearch(session.id, profile);

    // Fire-and-forget operator notification. Failure here must not block the
    // user from starting the diagnostic, so we swallow errors and log them.
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://diagnostic.rlkconsultingco.com';
    sendDiagnosticStartedNotification({
      companyName: profile.companyName,
      industryLabel: formatIndustryName(profile.industry),
      revenue: profile.revenue,
      employeeCount: profile.employeeCount,
      publicOrPrivate: profile.publicOrPrivate,
      regulatoryIntensity: profile.regulatoryIntensity,
      executiveName: profile.executiveName,
      executiveTitle: profile.executiveTitle,
      executiveEmail: profile.executiveEmail,
      websiteUrl: profile.websiteUrl,
      ticker: profile.ticker,
      sessionId: session.id,
      reportUrl: `${appUrl}/report?sessionId=${session.id}`,
      timestamp: new Date().toISOString(),
    }).catch((err) => {
      console.error('[POST /api/assessment/start] operator notification failed:', err);
    });

    return NextResponse.json(
      { session, questions, track },
      { status: 201 }
    );
  } catch (err: unknown) {
    console.error('[POST /api/assessment/start]', err);
    if (isStoreUnavailable(err)) {
      return NextResponse.json(
        {
          error:
            'The diagnostic is offline for a short time. Nothing you entered was lost. Please try again in a few minutes, or write to hello@rlkconsultingco.com and we will send your link.',
          code: 'store_unavailable',
        },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to create assessment session' },
      { status: 500 }
    );
  }
}
