// =============================================================================
// RLK AI Diagnostic. Engine test harness for the two-track redesign.
// Run: npx tsx scripts/test-diagnostic.ts
// Exercises routing, scoring, don't-know handling, visibility gap, composites,
// consistency, sensitivity, and legacy 61-question sessions.
// =============================================================================

import { getQuestionsForSession, getTrackQuestions, servedOptionCount } from '../src/lib/diagnostic/question-router';
import { READINESS_QUESTIONS, PERFORMANCE_TRACK_IDS, MATURITY_QUESTION, trackForMaturity } from '../src/lib/diagnostic/readiness-questions';
import { DIAGNOSTIC_QUESTIONS } from '../src/lib/diagnostic/questions';
import { QUESTION_BY_ID, isDontKnowResponse } from '../src/lib/diagnostic/questions-index';
import { QUESTION_BENCHMARKS, REPORT_BENCHMARKS } from '../src/lib/diagnostic/benchmarks';
import { SECTION_PROMPTS, SECTION_ORDER } from '../src/lib/ai/prompts';
import { runDiagnostic } from '../src/lib/diagnostic/engine';
import { computeVisibilityGap } from '../src/lib/diagnostic/scoring';
import type { AssessmentResponse, CompanyProfile, DiagnosticQuestion } from '../src/types/diagnostic';

let failures = 0;
function check(name: string, cond: boolean, detail?: string) {
  if (cond) {
    console.log(`  ok: ${name}`);
  } else {
    failures++;
    console.error(`  FAIL: ${name}${detail ? ` (${detail})` : ''}`);
  }
}

const profile = (over: Partial<CompanyProfile> = {}): CompanyProfile => ({
  companyName: 'Testco',
  industry: 'consulting_services',
  revenue: 25_000_000,
  employeeCount: 150,
  publicOrPrivate: 'private',
  regulatoryIntensity: 'moderate',
  primaryAIUseCases: [],
  ...over,
});

function respond(qs: DiagnosticQuestion[], pick: (q: DiagnosticQuestion, i: number) => number): AssessmentResponse[] {
  return qs.map((q, i) => {
    const idx = pick(q, i);
    const served = servedOptionCount(q);
    const score = idx < q.options.length ? q.options[idx].score : 0;
    if (idx >= served) throw new Error(`bad index ${idx} for ${q.id}`);
    return { questionId: q.id, selectedOptionIndex: idx, score, durationMs: 9000 };
  });
}

console.log('\n== Bank shape ==');
check('readiness bank has 22 questions', READINESS_QUESTIONS.length === 22, String(READINESS_QUESTIONS.length));
check('performance track has 22 survivors', PERFORMANCE_TRACK_IDS.length === 22, String(PERFORMANCE_TRACK_IDS.length));
check('legacy bank intact at 61', DIAGNOSTIC_QUESTIONS.length === 61, String(DIAGNOSTIC_QUESTIONS.length));
check('maturity question has 5 options', MATURITY_QUESTION.options.length === 5);
const dims = new Set(READINESS_QUESTIONS.map((q) => q.dimension));
check('readiness covers all 5 dimensions', dims.size === 5);
const perfQs = getTrackQuestions('performance');
check('every survivor id resolves', perfQs.length === 22);
const dupIds = new Set([...DIAGNOSTIC_QUESTIONS, ...READINESS_QUESTIONS].map((q) => q.id));
check('no id collisions across banks', dupIds.size === 83, String(dupIds.size));

console.log('\n== Benchmarks ==');
const servedR = getQuestionsForSession('consulting_services', 'not_started');
const servedP = getQuestionsForSession('insurance', 'in_production');
check('not_started routes to readiness', servedR.track === 'readiness');
check('in_production routes to performance', servedP.track === 'performance');
check('undefined maturity routes to performance', getQuestionsForSession('retail', undefined).track === 'performance');
check('all served readiness questions carry benchmarks', servedR.questions.every((q) => q.benchmark));
check('all served performance questions carry benchmarks', servedP.questions.every((q) => q.benchmark));
check('every served question ends with dont-know option', [...servedR.questions, ...servedP.questions].every((q) => q.options[q.options.length - 1].dontKnow === true));
check('benchmark map has no orphan ids', Object.keys(QUESTION_BENCHMARKS).every((id) => QUESTION_BY_ID.has(id)));

console.log('\n== Readiness scoring, high performer ==');
const rHigh = runDiagnostic(
  respond(getTrackQuestions('readiness'), (q) => q.options.length - 1), // best real answer
  profile({ aiMaturity: 'not_started' })
);
check('track recorded', rHigh.track === 'readiness');
check('overall score high', rHigh.overallScore >= 85, String(rHigh.overallScore));
check('no visibility gap', (rHigh.visibilityGap?.total ?? 0) === 0);
check('all 5 dimensions scored', rHigh.dimensionScores.every((d) => d.questionCount > 0));
check('composites computed from R components', rHigh.compositeIndices.every((c) => c.components.length > 0 && c.components.every((x) => x.questionId.startsWith('R-'))));

console.log('\n== Readiness scoring, low + dont-know cluster ==');
const rq = getTrackQuestions('readiness');
// ET all dont-know; other answers varied so the only long identical run is
// the dont-know cluster itself, which must NOT read as straight-lining.
const rMixed = runDiagnostic(
  respond(rq, (q, i) => (q.dimension === 'economic_translation' ? q.options.length : i % 3)),
  profile({ aiMaturity: 'exploring' })
);
const etScore = rMixed.dimensionScores.find((d) => d.dimension === 'economic_translation')!;
check('ET dont-knows excluded from scoring', etScore.questionCount === 0, JSON.stringify(etScore));
check('visibility gap total = 4', rMixed.visibilityGap?.total === 4, String(rMixed.visibilityGap?.total));
check('visibility gap dimension attribution', rMixed.visibilityGap?.byDimension.economic_translation === 4);
check('dont-know never flags consistency', (rMixed.consistencyFlags ?? []).every((f) => !f.questionPairIds.some((id) => rMixed.visibilityGap!.questionIds.includes(id))));
check('sensitivity skips dont-know questions', (rMixed.sensitivityAnalysis?.topImpactQuestions ?? []).every((i) => !rMixed.visibilityGap!.questionIds.includes(i.questionId)));
check('quality not suspect from dont-know streak', rMixed.responseQuality?.straightLineDetected === false || rMixed.responseQuality?.qualityGrade !== 'suspect');

console.log('\n== Performance track, contradiction pair fires ==');
const pq = getTrackQuestions('performance');
const pResp = respond(pq, (q) => {
  if (q.id === 'ET-01') return 0; // no measurement (score 0-1)
  if (q.id === 'ET-04') return q.options.length - 1; // strong translation
  return 2;
});
const pRes = runDiagnostic(pResp, profile({ aiMaturity: 'in_production', primaryAIUseCases: ['Data Analytics / BI'] }));
check('track recorded performance', pRes.track === 'performance');
check('ET-01/ET-04 contradiction flagged', (pRes.consistencyFlags ?? []).some((f) => f.questionPairIds.includes('ET-01') && f.questionPairIds.includes('ET-04')));
check('composites use performance components', pRes.compositeIndices.every((c) => c.components.every((x) => !x.questionId.startsWith('R-'))));

console.log('\n== Legacy 61-question session still scores ==');
const legacyResp = DIAGNOSTIC_QUESTIONS.map((q, i) => ({
  questionId: q.id,
  selectedOptionIndex: i % q.options.length,
  score: q.options[i % q.options.length].score,
}));
const legacy = runDiagnostic(legacyResp, profile());
check('legacy defaults to performance track', legacy.track === 'performance');
check('legacy scores computed', legacy.overallScore > 0 && legacy.dimensionScores.every((d) => d.questionCount > 0));
check('legacy has zero visibility gap', (legacy.visibilityGap?.total ?? 0) === 0);
check('legacy confidence sane', legacy.stageClassification.confidence >= 0.65 && legacy.stageClassification.confidence <= 1);

console.log('\n== isDontKnowResponse boundary ==');
const anyR = READINESS_QUESTIONS[0];
check('index at options.length is dont-know', isDontKnowResponse(anyR.id, anyR.options.length));
check('real answers are not dont-know', !isDontKnowResponse(anyR.id, 0) && !isDontKnowResponse(anyR.id, anyR.options.length - 1));
check('unknown question id is safe', !isDontKnowResponse('NOPE-99', 3));

console.log('\n== Voice audit of question banks ==');
const allText = [...READINESS_QUESTIONS, ...getTrackQuestions('performance')]
  .flatMap((q) => [q.text, q.subtext ?? '', ...q.options.map((o) => o.text)])
  .join(' ');
const benchText = Object.values(QUESTION_BENCHMARKS).map((b) => b.stat + ' ' + b.source).join(' ');
check('no em dashes anywhere', !allText.includes('—') && !benchText.includes('—'));
check('no "honest" tic', !/honest/i.test(allText) && !/honest/i.test(benchText));
check('no "journey"', !/journey/i.test(allText));
check('no "leverage synergies" corporate slop', !/synerg/i.test(allText));

const gap = computeVisibilityGap(rMixed.responses);
check('computeVisibilityGap standalone agrees', gap.total === rMixed.visibilityGap?.total);

console.log('\n== Archetypes ==');
check('high performer gets balanced-ahead archetype', rHigh.archetype?.key === 'balanced_ahead', rHigh.archetype?.key);
check('archetype has name/line/description', !!(rHigh.archetype?.name && rHigh.archetype?.line && rHigh.archetype?.description));
const rGapHeavy = runDiagnostic(
  respond(rq, (q) => (q.dimension === 'economic_translation' || q.dimension === 'workflow_integration' ? q.options.length : 2)),
  profile({ aiMaturity: 'not_started' })
);
check('heavy dont-know cluster gets instrumentless archetype', rGapHeavy.archetype?.key === 'flying_instrumentless', rGapHeavy.archetype?.key);
const pFastBlind = runDiagnostic(
  respond(pq, (q) => {
    if (q.dimension === 'economic_translation') return 0;
    if (q.dimension === 'adoption_behavior' || q.dimension === 'decision_velocity') return q.options.length - 1;
    return 2;
  }),
  profile({ aiMaturity: 'in_production', primaryAIUseCases: ['Data Analytics / BI'] })
);
check('fast+blind pattern gets fast_blind archetype', pFastBlind.archetype?.key === 'fast_blind', pFastBlind.archetype?.key);
const archVoice = [rHigh, rGapHeavy, pFastBlind].map(r => (r.archetype!.name + ' ' + r.archetype!.line + ' ' + r.archetype!.description)).join(' ');
check('archetype copy has no em dashes or honest/journey', !archVoice.includes('—') && !/honest|journey|not just/i.test(archVoice));

console.log('\n== Fix-first dollars ==');
const lever = pFastBlind.sensitivityAnalysis?.topImpactQuestions?.find(i => i.annualValueDelta !== undefined);
check('top sensitivity items carry annualValueDelta', lever !== undefined);
check('annualValueDelta is non-negative and finite', lever !== undefined && Number.isFinite(lever.annualValueDelta) && lever.annualValueDelta! >= 0, String(lever?.annualValueDelta));
const pricedCount = (pFastBlind.sensitivityAnalysis?.topImpactQuestions ?? []).filter(i => i.annualValueDelta !== undefined).length;
check('exactly top 3 items priced', pricedCount === 3, String(pricedCount));

console.log('\n== AI agents coverage (2026-12-E1) ==');
const as10 = QUESTION_BY_ID.get('AS-10')!;
const wi05 = QUESTION_BY_ID.get('WI-05')!;
check('AS-10 and WI-05 name AI agents', /agents/i.test(as10.text) && /agents/i.test(wi05.text));
check('AS-10 scores unchanged', as10.options.filter(o => !o.dontKnow).map(o => o.score).join(',') === '0,1,2,4,5');
check('WI-05 scores unchanged', wi05.options.filter(o => !o.dontKnow).map(o => o.score).join(',') === '0,1,2,4,5');
check('report benchmarks carry an agents theme', REPORT_BENCHMARKS.some(g => /agent/i.test(g.theme) && g.facts.length >= 2));
check('every benchmark names a source with a year', [...Object.values(QUESTION_BENCHMARKS), ...REPORT_BENCHMARKS.flatMap(g => g.facts)].every(f => /20\d\d/.test(f.source)));
check('governance prompt asks about agent controls', /AI agents: where the answers/.test(SECTION_PROMPTS['security-governance-risk'](pFastBlind).user));
check('governance prompt carries dated regulatory facts', /REGULATORY DATES \(verified/.test(SECTION_PROMPTS['security-governance-risk'](pFastBlind).user));

console.log('\n== Score comparison stated once (2026-12-R1) ==');
const owners = ['ai-posture-diagnosis', 'competitive-positioning'];
for (const slug of SECTION_ORDER) {
  const user = SECTION_PROMPTS[slug](pFastBlind).user;
  const told = /Reference this comparison once, early/.test(user);
  const barred = /Do not restate the overall score against the industry average/.test(user);
  check(`${slug} ${owners.includes(slug) ? 'owns' : 'does not restate'} the comparison`, owners.includes(slug) ? told && !barred : barred && !told);
}

console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} CHECKS FAILED`);
process.exit(failures === 0 ? 0 : 1);
