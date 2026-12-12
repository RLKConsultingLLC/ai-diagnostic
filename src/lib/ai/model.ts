// =============================================================================
// RLK AI Diagnostic. One place for the model and its request settings
// =============================================================================
// Every Claude call in the app spreads one of these into messages.create, so a
// model change is a one-line edit here.
//
// Claude Sonnet 5.5 thinks before it answers and that thinking counts against
// max_tokens. Size every reply with maxTokens() so a section is never cut off
// mid-sentence, and pick effort by the job: "low" for short structured output,
// "medium" for the report narrative a leader will actually read.
// =============================================================================

export const MODEL = 'claude-sonnet-5-5';

/** Short, structured or mechanical output: JSON, line edits, one-paragraph insights. */
export const FAST_CALL = {
  model: MODEL,
  output_config: { effort: 'low' as const },
};

/** Long-form report prose. */
export const NARRATIVE_CALL = {
  model: MODEL,
  output_config: { effort: 'medium' as const },
};

const THINKING_HEADROOM = 6000;

/** max_tokens for a reply of the given length, with room for thinking. */
export function maxTokens(replyTokens: number): number {
  return replyTokens + THINKING_HEADROOM;
}
