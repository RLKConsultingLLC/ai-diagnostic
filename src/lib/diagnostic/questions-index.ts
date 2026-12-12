// =============================================================================
// RLK AI Diagnostic. Unified Question Index
// =============================================================================
// Leaf module: every question that has ever been served, across the legacy
// 61-question bank and the readiness bank. Used by scoring, quality,
// consistency, and sensitivity so historical sessions and both tracks resolve
// through one lookup. Import this, not the banks, for id lookups.
// =============================================================================

import type { DiagnosticQuestion } from '@/types/diagnostic';
import { DIAGNOSTIC_QUESTIONS } from './questions';
import { READINESS_QUESTIONS } from './readiness-questions';

export const ALL_QUESTIONS: DiagnosticQuestion[] = [
  ...DIAGNOSTIC_QUESTIONS,
  ...READINESS_QUESTIONS,
];

export const QUESTION_BY_ID: Map<string, DiagnosticQuestion> = new Map(
  ALL_QUESTIONS.map((q) => [q.id, q])
);

/**
 * True when the response at this option index is an "I don't know" answer.
 * The don't-know option is appended at serve time, one index past the bank's
 * stored options. Legacy sessions never selected an index that far, so they
 * can never be flagged retroactively.
 */
export function isDontKnowResponse(
  questionId: string,
  selectedOptionIndex: number
): boolean {
  const q = QUESTION_BY_ID.get(questionId);
  if (!q) return false;
  if (q.options[selectedOptionIndex]?.dontKnow) return true;
  return selectedOptionIndex === q.options.length;
}
