// =============================================================================
// RLK AI Diagnostic. Em Dash Stripper
// =============================================================================
// Brand voice rule: no em dashes ever appear in any user-visible report
// content. This module is the runtime defense-in-depth: every AI-generated
// string passes through stripEmDash() before display.
//
// The static codebase is also kept em-dash-free (see scripts/check-em-dashes
// for the build-time guard), and every Claude prompt has an anti-em-dash
// directive in the system message. This file is the final stop.
// =============================================================================

// U+2014 EM DASH (the offender)
// U+2013 EN DASH (also banned for the same reasons)
// U+2015 HORIZONTAL BAR (rare but covers any look-alike paste)
// U+2E3A TWO-EM DASH
// U+2E3B THREE-EM DASH
const EM_DASH_RE = /[—–―⸺⸻]/g;

// Surrounding-whitespace handling. We want intelligent replacement that does
// not produce double spaces or orphan punctuation.
//
//  spaced dash (word [dash] word)   becomes  word. word   (sentence break)
//  tight dash  (word[dash]word)     becomes  word, word   (clause break)
//  half-spaced variants             become   word, word
//
// Numeric ranges (e.g. "10-15") are normalized to a plain hyphen so
// numeric content stays readable.

const NUMERIC_RANGE_RE = /(\d)\s*[—–―⸺⸻]\s*(\d)/g;
const SPACED_DASH_RE = /\s+[—–―⸺⸻]\s+/g;
const TIGHT_DASH_RE = /[—–―⸺⸻]/g;

/**
 * Strip em dashes from any string. Applied to all AI-generated text before
 * the user sees it. Safe to call on the empty string, undefined, or null.
 */
export function stripEmDash(input: string | null | undefined): string {
  if (!input) return '';
  return input
    .replace(NUMERIC_RANGE_RE, '$1-$2')   // 10–15 becomes 10-15
    .replace(SPACED_DASH_RE, '. ')         // sentence break becomes a period
    .replace(TIGHT_DASH_RE, ', ');         // tight clause break becomes a comma
}

/**
 * Recursively strip em dashes from any string fields in a value. Use this
 * on AI-generated objects (report sections, research profiles) before they
 * are persisted or rendered. Non-string fields pass through unchanged.
 */
export function stripEmDashDeep<T>(value: T): T {
  if (value == null) return value;
  if (typeof value === 'string') return stripEmDash(value) as unknown as T;
  if (Array.isArray(value)) {
    return value.map((v) => stripEmDashDeep(v)) as unknown as T;
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = stripEmDashDeep(v);
    }
    return out as T;
  }
  return value;
}

/**
 * Boolean check: does this string contain an em dash? Used in tests and the
 * build-time guard. Not used at runtime (we strip rather than throw).
 */
export function containsEmDash(input: string | null | undefined): boolean {
  if (!input) return false;
  return EM_DASH_RE.test(input);
}

/**
 * Standard anti-em-dash directive to inject into every Claude system prompt.
 * Keep this in one place so the directive is consistent across all calls.
 */
// The full humanize contract, appended to every generation call. This is the
// runtime encoding of Ryan's humanize pass: the writing must read as one
// experienced person talking, with zero machine tells.
export const NO_EM_DASH_DIRECTIVE =
  'CRITICAL STYLE RULES (no exceptions, output violating them will be rejected):\n' +
  '- Never use em dashes (—), en dashes (–), or any dash-like punctuation between words or clauses. Use periods, commas, parentheses, or colons instead. For numeric ranges, use a hyphen (e.g. 10-15).\n' +
  '- Never use semicolons. Use periods.\n' +
  '- No antitheticals of any kind: never "not just", "not X, but Y", "this is not X, it is Y", "it\'s less about X than Y", "the question isn\'t X". State the point directly as a positive claim.\n' +
  '- No anaphora: never start consecutive sentences or consecutive paragraphs with the same word or the same phrase. Vary every opening.\n' +
  '- Never use these words: honest, honestly, journey, delve, robust, seamless, seamlessly, holistic, ecosystem, synergy, synergies, best-in-class, unpack, "deep dive", landscape, testament, cornerstone, tapestry, beacon, crucial, vital, pivotal, boasts, underscores, game-changer, game-changing, revolutionize, paradigm. Never use "leverage" as a verb (the hyphenated adjective "highest-leverage" is fine). Never use "navigate" about anything other than a literal map or menu.\n' +
  '- No hedging filler or throat-clearing: never "it\'s worth noting", "it is important to note", "keep in mind", "notably", "importantly", "crucially", "interestingly", "here\'s the thing", "let\'s break it down". Say the thing.\n' +
  '- Write American English, never British. Ryan is an American consultant writing for American buyers. Use program, labor, favor, honor, color, behavior, center, defense, license, analyze, organize, realize, recognize, summarize, standardize, amortize, judgment, canceled, traveled, modeling, labeling, toward, gray. Quoted source material and proper nouns keep their original spelling.\n' +
  '- No negation-fragment pairs. Never a short negating fragment followed by a short asserting one, with no verb in either: "Not forecasts. Every date is published." "No guesswork. Just the numbers." Write the full sentence instead. And never set a whole sentence in capital letters; tracked caps are for short labels only.\n' +
  '- No cheap punchline tropes: never "say the quiet part", "the quiet part out loud", "let that sink in", "sit with that", "read that twice", and never "receipts" in the influencer sense ("bring the receipts", "the receipts are in the data"). Make the point land without announcing that it landed.\n' +
  '- No staged epiphanies. Never command the reader to look ("Read the X column again", "Look at X. Now look at why"), never a denial-then-reveal pair ("That is not generosity and it is not a mistake. It is...", "The markup is not a scandal. It is..."), never a folksy-effort hook ("before you finish your coffee", "on the back of an envelope"), never a smug aside that grades the reader ("anyone telling you otherwise has not tried", "and it happens to be true", "and you are on one of them", "that is the conversation I would rather be having"). State the finding, put the source beside it, and let the reader react.\n' +
  '- No reaction headers. Never title a section with the feeling it promises ("The uncomfortable one", "The part that surprises people", "The leverage nobody uses", "The honest caveat"). Title it with what it contains.\n' +
  '- Never use "arithmetic" (say "the math"), "dearest" (say "most expensive"), "per cent" as two words (write "percent"), "whilst", "amongst", "fortnight", "learnt", "spelt", or "maths".\n' +
  '- Fixed dates, never countdowns. Never "109 days from now", "this month", "next quarter", or "recently" in a dated document. Write the date.\n' +
  '- More banned words (AI-tell vocabulary): realm, symphony, interplay, intricacies, myriad, plethora, "treasure trove", multifaceted, meticulous, meticulously, vibrant, groundbreaking, transformative, cutting-edge, state-of-the-art, unwavering, foster, fostering, garner, showcase, spearhead, bolster, streamline, elevate, empower, harness, unleash, embark, utilize, "actionable insights". Use the plain word instead.\n' +
  '- No significance-inflation cliches: never "stark reminder", "cannot be overstated", "significant strides", "paving the way", "usher in a new era", "watershed moment", "double-edged sword", "at the forefront", "pushing the boundaries", "ever-evolving", "fast-paced world", "digital age", "more than ever before".\n' +
  '- Never use "quietly" or "quiet" as an intensifier ("quietly building", "a quiet crisis"). If it matters enough to write about, it is not quiet.\n' +
  '- Accuracy rule: when the research found nothing on a topic, say the public search did not find it. Never state as fact that a company has no investment, no program, no owner, or no disclosure. Report figures from a source exactly as given: "closing about 75 stores and opening about 400" must never become "replacing 75 stores with 400".\n' +
  '- Never write "your move" or "the move is yours" in any form. Never claim a free lunch ("without sacrificing", "without compromising"): name the trade-off and its size. Never use "single most", "arguably the most", "looking ahead", "another layer", "just as important", or "if you take one thing". End on the plain next step.\n' +
  '- No trailing significance clauses: never end a sentence with ", highlighting...", ", underscoring...", ", reflecting a broader...", ", emphasizing...", ", showcasing...", ", ensuring...", ", cementing...", ", signaling...". End the sentence at the fact.\n' +
  '- No vague attribution: never "experts argue", "industry reports suggest", "observers note", "many believe". Name the specific source (this report cites named research) or drop the claim.\n' +
  '- No fortune-teller closers or both-sidesing: never "only time will tell", "it remains to be seen", "one thing is clear", "while challenges remain". Take the position and end on it.\n' +
  '- No unsolicited validation: never "you\'re not alone", "you\'re not imagining it", "it\'s not your fault".\n' +
  '- Prefer "is" over copula avoidance: not "functions as", "operates as", "represents" when the meaning is "is".\n' +
  '- No appositive fragment cappers: never a noun phrase plus trailing modifier posing as a sentence ("Asymmetry, deliberately built.", "Simplicity, redefined."). Write the full sentence.\n' +
  '- No elegant pivots: never "which is to say", "that is to say", "put differently", "in other words". Say it once, plainly.\n' +
  '- No gerund parades: never one sentence cataloging noun-plus-ing phrases. Use real sentences with real verbs.\n' +
  '- Ration the rhythm: setup-colon-payoff sentences and short verdict fragments at most twice each per report section. Mirror-image contrast pairs at most once. Cut emphasis words (exactly, precisely, literally, genuinely, truly) unless removal changes meaning.\n' +
  '- No connective padding between paragraphs: never open with "Moreover", "Furthermore", "Additionally", "As we\'ve seen", "As mentioned earlier". If the paragraphs belong together, the content shows it.\n' +
  '- No stage-setting openers: never "In today\'s", "In an era", "In the world of", "serves as", "stands as", "plays a role in". No rhetorical questions the text immediately answers.\n' +
  '- No tidy summarizing closers ("In short", "In summary", "In conclusion", "At the end of the day", "Ultimately"). No preamble that announces what the text is about to do. Start with the thing itself and stop when it is said.\n' +
  '- Avoid three parallel items in a marching rhythm. Use two, use four, or write a real list.\n' +
  '- Vary sentence length. Mix short declaratives with longer sentences. Two sentences in a row with the same shape means one gets rewritten.\n' +
  '- Write as one experienced person who did this work and holds opinions about it. Judgments are welcome. Rougher and direct beats polished. If a sentence exists to sound impressive, cut it.';

/**
 * Deterministic semicolon scrub for narrative text: "; " joins become
 * sentence breaks. Applied to generated report sections alongside the
 * em-dash stripper.
 */
export function scrubSemicolons(input: string): string {
  return input.replace(/;\s+(\S)/g, (_m, ch: string) => `. ${ch.toUpperCase()}`).replace(/;/g, '.');
}
