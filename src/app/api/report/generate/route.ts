// =============================================================================
// POST /api/report/generate
// =============================================================================
// Generates an AI-powered diagnostic report from a completed diagnostic.
// Incorporates background research data (10-K, news, leadership intel) if
// available. this is what makes the report feel deeply custom.
// =============================================================================

import { NextRequest, NextResponse } from 'next/server';
import { rateLimit } from '@/lib/security/rate-limit';
import { getSession, updateSession } from '@/lib/db/store';
import { generateFullReport } from '@/lib/ai/generate';
import { getResearchProfile, getResearchStatus } from '@/lib/research/engine';
import { computeResearchAdjustments } from '@/lib/diagnostic/research-integration';
// Report generation calls Claude nine times in parallel, with style retries.
export const maxDuration = 300;

export async function POST(request: NextRequest) {
  const limited = await rateLimit(request, 'report', 30, 3600);
  if (limited) return limited;

  try {
    const body = await request.json();
    const { sessionId, force } = body as { sessionId: string; force?: boolean };

    if (!sessionId) {
      return NextResponse.json(
        { error: 'sessionId is required' },
        { status: 400 }
      );
    }

    const session = await getSession(sessionId);
    if (!session) {
      return NextResponse.json(
        { error: `Session not found: ${sessionId}` },
        { status: 404 }
      );
    }

    if (!session.diagnosticResult) {
      return NextResponse.json(
        { error: 'Diagnostic has not been completed for this session. Submit responses first.' },
        { status: 400 }
      );
    }

    // A finished report is served as stored. Before December 2026 every page
    // view regenerated it: nine Claude calls, up to a minute of waiting, and a
    // report whose wording changed between visits. Regenerating now takes
    // force: true plus the admin token.
    const adminToken = process.env.ADMIN_TOKEN;
    const forced =
      force === true && Boolean(adminToken) && request.headers.get('x-admin-token') === adminToken;
    if (session.generatedReport && !forced) {
      return NextResponse.json({
        report: session.generatedReport,
        paid: session.status === 'paid',
        cached: true,
      });
    }

    // Fetch background research if available
    // This was kicked off when the assessment started and has been running
    // in parallel while the customer answered diagnostic questions
    const researchProfile = await getResearchProfile(sessionId);
    const researchStatus = await getResearchStatus(sessionId);

    if (researchProfile) {
      console.log(
        `[Report] Research available for ${session.companyProfile.companyName}: ` +
        `${researchProfile.sourcesConsulted} sources, ` +
        `confidence: ${researchProfile.confidenceLevel}`
      );
    } else {
      console.log(
        `[Report] No research available (status: ${researchStatus?.status || 'not started'}). ` +
        `Generating report with diagnostic data only.`
      );
    }

    // Run research-diagnostic integration if research is available
    if (researchProfile && session.diagnosticResult) {
      const adjustments = computeResearchAdjustments(
        session.diagnosticResult,
        researchProfile
      );

      // Attach research alignment narrative for AI prompt context
      session.diagnosticResult.researchAlignment = adjustments.narrative;

      // Apply confidence modifier
      if (adjustments.confidenceModifier !== 0) {
        session.diagnosticResult.stageClassification.confidence = Math.max(
          0.65,
          Math.min(
            1.0,
            session.diagnosticResult.stageClassification.confidence +
              adjustments.confidenceModifier
          )
        );
      }

      if (adjustments.discrepancies.length > 0) {
        console.log(
          `[Report] Research-diagnostic discrepancies: ${adjustments.discrepancies.length} found. ` +
          `Confidence modifier: ${adjustments.confidenceModifier > 0 ? '+' : ''}${adjustments.confidenceModifier.toFixed(2)}`
        );
      }
    }

    // Generate the full AI report. enriched with research if available
    const report = await generateFullReport(session.diagnosticResult, researchProfile ?? undefined);

    // Preserve 'paid' status. never downgrade it to 'report_generated'
    const statusUpdate = session.status === 'paid' ? 'paid' : 'report_generated';
    await updateSession(sessionId, {
      generatedReport: report,
      status: statusUpdate,
    });

    return NextResponse.json({
      report,
      paid: statusUpdate === 'paid',
      researchAvailable: !!researchProfile,
      researchConfidence: researchProfile?.confidenceLevel,
      sourcesConsulted: researchProfile?.sourcesConsulted || 0,
    });
  } catch (err: unknown) {
    console.error('[POST /api/report/generate]', err);
    return NextResponse.json(
      { error: 'Failed to generate report' },
      { status: 500 }
    );
  }
}
