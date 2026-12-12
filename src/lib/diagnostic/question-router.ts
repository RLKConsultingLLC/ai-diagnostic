// =============================================================================
// RLK AI Diagnostic. Track-Aware Question Router
// =============================================================================
// Serves the question set for a session:
//   - Chooses the track from the respondent's AI maturity (sorting question).
//       readiness   → 22 R-* questions answerable with zero AI activity
//       performance → the sharpest 22 of the original bank (IDs unchanged)
//   - Applies industry-specific examples as subtext.
//   - Injects the verified benchmark fact shown after each answer.
//   - Appends an "I don't know" option to every question. Choosing it is
//     excluded from scoring and counted as a visibility gap, not a zero.
// =============================================================================

import type {
  AIMaturity,
  AssessmentTrack,
  DiagnosticQuestion,
  Industry,
} from '@/types/diagnostic';
import { DIAGNOSTIC_QUESTIONS } from './questions';
import {
  READINESS_QUESTIONS,
  PERFORMANCE_TRACK_IDS,
  trackForMaturity,
} from './readiness-questions';
import { QUESTION_BENCHMARKS } from './benchmarks';

export { trackForMaturity };

// The don't-know option appended to every served question.
export const DONT_KNOW_TEXT = 'I don\'t know. Nobody has ever measured or asked.';

function withDontKnow(q: DiagnosticQuestion): DiagnosticQuestion {
  if (q.options.some((o) => o.dontKnow)) return q;
  return {
    ...q,
    options: [...q.options, { text: DONT_KNOW_TEXT, score: 0, dontKnow: true }],
  };
}

function withIndustryExample(q: DiagnosticQuestion, industry: Industry): DiagnosticQuestion {
  const example = q.industryExamples?.[industry];
  if (!example) return q;
  const subtext = q.subtext ? `${q.subtext}\n${example}` : example;
  return { ...q, subtext };
}

function withBenchmark(q: DiagnosticQuestion): DiagnosticQuestion {
  const benchmark = QUESTION_BENCHMARKS[q.id];
  return benchmark ? { ...q, benchmark } : q;
}

/**
 * The base bank for a track, without serve-time decoration.
 */
export function getTrackQuestions(track: AssessmentTrack): DiagnosticQuestion[] {
  if (track === 'readiness') return READINESS_QUESTIONS;
  const byId = new Map(DIAGNOSTIC_QUESTIONS.map((q) => [q.id, q]));
  return PERFORMANCE_TRACK_IDS
    .map((id) => byId.get(id))
    .filter((q): q is DiagnosticQuestion => q !== undefined);
}

/**
 * The fully decorated question set served to a respondent.
 */
export function getQuestionsForSession(
  industry: Industry,
  maturity: AIMaturity | undefined
): { track: AssessmentTrack; questions: DiagnosticQuestion[] } {
  // Sessions without a maturity answer (legacy links, old sessions) get the
  // performance track, which matches the original behavior.
  const track: AssessmentTrack = maturity ? trackForMaturity(maturity) : 'performance';
  const questions = getTrackQuestions(track).map((q) =>
    withDontKnow(withBenchmark(withIndustryExample(q, industry)))
  );
  return { track, questions };
}

/**
 * Backward-compatible export used by the legacy questions endpoint.
 * Serves the performance track with industry examples applied.
 */
export function getQuestionsForIndustry(industry: Industry): DiagnosticQuestion[] {
  return getQuestionsForSession(industry, 'in_production').questions;
}

// Unified lookup across banks lives in questions-index.ts (leaf module).
export { ALL_QUESTIONS, QUESTION_BY_ID, isDontKnowResponse } from './questions-index';

/**
 * Option count as served (bank options + appended don't-know), for validating
 * submitted responses.
 */
export function servedOptionCount(question: DiagnosticQuestion): number {
  const hasDontKnow = question.options.some((o) => o.dontKnow);
  return question.options.length + (hasDontKnow ? 0 : 1);
}
