// =============================================================================
// POST /api/assessment/submit
// =============================================================================
// Accepts completed responses, runs the diagnostic engine, and returns results.
// =============================================================================

import { NextRequest, NextResponse } from 'next/server';
import { rateLimit } from '@/lib/security/rate-limit';
import { getSession, updateSession } from '@/lib/db/store';
import { runDiagnostic } from '@/lib/diagnostic/engine';
import { QUESTION_BY_ID } from '@/lib/diagnostic/questions-index';
import { servedOptionCount } from '@/lib/diagnostic/question-router';
import type { AssessmentResponse } from '@/types/diagnostic';

export async function POST(request: NextRequest) {
  const limited = await rateLimit(request, 'submit', 40, 3600);
  if (limited) return limited;

  try {
    const body = await request.json();
    const { sessionId, responses } = body as {
      sessionId: string;
      responses: AssessmentResponse[];
    };

    // Validate inputs
    if (!sessionId) {
      return NextResponse.json(
        { error: 'sessionId is required' },
        { status: 400 }
      );
    }

    if (!Array.isArray(responses) || responses.length === 0) {
      return NextResponse.json(
        { error: 'responses must be a non-empty array' },
        { status: 400 }
      );
    }

    // Validate each response has a valid question and score. Questions are
    // served with an appended "I don't know" option one index past the bank's
    // stored options; it carries a score of 0.
    for (const r of responses) {
      const question = QUESTION_BY_ID.get(r.questionId);
      if (!question) {
        return NextResponse.json(
          { error: `Invalid questionId: ${r.questionId}` },
          { status: 400 }
        );
      }
      const maxIndex = servedOptionCount(question) - 1;
      if (r.selectedOptionIndex < 0 || r.selectedOptionIndex > maxIndex) {
        return NextResponse.json(
          { error: `Invalid option index ${r.selectedOptionIndex} for question ${r.questionId}` },
          { status: 400 }
        );
      }
      // Verify submitted score matches the actual option score (prevents
      // tampering). The appended don't-know option scores 0.
      const expectedScore =
        r.selectedOptionIndex < question.options.length
          ? question.options[r.selectedOptionIndex]?.score
          : 0;
      if (expectedScore !== undefined && r.score !== expectedScore) {
        return NextResponse.json(
          { error: `Score mismatch for question ${r.questionId}` },
          { status: 400 }
        );
      }
    }

    // Fetch session
    const session = await getSession(sessionId);
    if (!session) {
      return NextResponse.json(
        { error: `Session not found: ${sessionId}` },
        { status: 404 }
      );
    }

    // Run the diagnostic engine on the session's track
    const result = runDiagnostic(responses, session.companyProfile, session.track);

    // Persist results to session
    await updateSession(sessionId, {
      responses,
      status: 'completed',
      diagnosticResult: result,
      currentQuestionIndex: responses.length,
    });

    return NextResponse.json({ result });
  } catch (err: unknown) {
    console.error('[POST /api/assessment/submit]', err);
    return NextResponse.json(
      { error: 'Failed to process assessment submission' },
      { status: 500 }
    );
  }
}
