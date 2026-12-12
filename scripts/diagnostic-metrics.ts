// =============================================================================
// RLK AI Diagnostic. Engagement and funnel metrics for the evolution review.
// Run: npx tsx scripts/diagnostic-metrics.ts [--days 62] [--no-save] [--json]
//
// Reads every session in the window straight from Upstash (creds from
// .env.local), drops internal test sessions (evolution/config.json
// excludePatterns), and prints a readable summary: funnel, drop-off by
// question, don't-know rate by question, track and maturity split, scores,
// archetypes, dimensions, industries, timing, response quality. Saves a JSON
// snapshot to evolution/snapshots/<date>.json and diffs against the previous
// snapshot so each bi-monthly review can say what moved.
//
// Read-only. Never writes to Redis. Upstash REST is DNS-blocked from the
// sandboxed shell; run with the sandbox off.
// =============================================================================

import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { Redis } from '@upstash/redis';
import { getQuestionsForSession } from '../src/lib/diagnostic/question-router';
import { QUESTION_BY_ID, isDontKnowResponse } from '../src/lib/diagnostic/questions-index';
import type { AssessmentSession } from '../src/types/diagnostic';

// --- args --------------------------------------------------------------------
const argv = process.argv.slice(2);
const argValue = (flag: string): string | undefined => {
  const i = argv.indexOf(flag);
  return i >= 0 ? argv[i + 1] : undefined;
};
const root = new URL('..', import.meta.url);
const config = JSON.parse(readFileSync(new URL('evolution/config.json', root), 'utf8'));
const days = Number(argValue('--days') ?? config.windowDays ?? 62);
const save = !argv.includes('--no-save');
const jsonOnly = argv.includes('--json');

// --- creds (never printed) ---------------------------------------------------
const env: Record<string, string> = {};
for (const line of readFileSync(new URL('.env.local', root), 'utf8').split('\n')) {
  const m = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
  if (!m) continue;
  let v = m[2].replace(/^"(.*)"$/, '$1');
  if (v.endsWith('\\n')) v = v.slice(0, -2);
  env[m[1]] = v;
}
const redisUrl = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL;
const redisToken = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN;
if (!redisUrl || !redisToken) {
  console.error('Missing UPSTASH_REDIS_REST_URL/TOKEN (or KV_REST_API_URL/TOKEN) in .env.local. Pull them with `npx vercel@latest env pull` (see vercel_cli_quirks memory).');
  process.exit(2);
}
const redis = new Redis({ url: redisUrl, token: redisToken });

// --- helpers -----------------------------------------------------------------
const DAY = 86_400_000;
const now = Date.now();
const since = now - days * DAY;
const pct = (a: number, b: number) => (b > 0 ? +((a / b) * 100).toFixed(1) : null);
const median = (xs: number[]) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : +((s[m - 1] + s[m]) / 2).toFixed(1);
};
const quartiles = (xs: number[]) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const q = (p: number) => s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))];
  return { p25: q(0.25), p50: q(0.5), p75: q(0.75), min: s[0], max: s[s.length - 1] };
};
const inc = (o: Record<string, number>, k: string | undefined | null, by = 1) => {
  const key = k || 'unknown';
  o[key] = (o[key] || 0) + by;
};
const sortDesc = (o: Record<string, number>) => Object.entries(o).sort(([, a], [, b]) => b - a);
const minutesBetween = (a?: string, b?: string) =>
  a && b ? +((new Date(b).getTime() - new Date(a).getTime()) / 60000).toFixed(1) : null;
const excludeRes: RegExp[] = (config.excludePatterns || []).map((p: string) => new RegExp(p, 'i'));
const isInternal = (s: AssessmentSession) => {
  const hay = [s.companyProfile?.companyName, s.companyProfile?.executiveEmail].filter(Boolean).join(' ');
  return excludeRes.some((re) => re.test(hay));
};
const shortText = (id: string) => {
  const q = QUESTION_BY_ID.get(id);
  const t = (q as any)?.text || (q as any)?.question || '';
  return t.length > 90 ? t.slice(0, 87) + '...' : t;
};

async function main() {
// --- load --------------------------------------------------------------------
const INDEX = 'diag:sessions:index';
const totalEver = await redis.zcount(INDEX, 0, now + DAY);
const ids = (await redis.zrange(INDEX, since, now + DAY, { byScore: true })) as string[];
const sessions: AssessmentSession[] = [];
for (let i = 0; i < ids.length; i += 50) {
  const keys = ids.slice(i, i + 50).map((id) => `diag:session:${id}`);
  const raws = (await redis.mget(...keys)) as (string | AssessmentSession | null)[];
  for (const raw of raws) {
    if (!raw) continue;
    sessions.push(typeof raw === 'string' ? JSON.parse(raw) : raw);
  }
}
const internal = sessions.filter(isInternal);
const real = sessions.filter((s) => !isInternal(s));

// --- funnel ------------------------------------------------------------------
const byStatus: Record<string, number> = {};
let answeredOne = 0, completed = 0, reportGenerated = 0, unlocked = 0, paid = 0;
const completionMinutes: number[] = [];
const perQuestionMs: number[] = [];
const dropOffByQuestion: Record<string, number> = {};
const dontKnowSeen: Record<string, number> = {};
const dontKnowHit: Record<string, number> = {};
const trackCount: Record<string, number> = {};
const maturityCount: Record<string, number> = {};
const industryCount: Record<string, number> = {};
const revenueBand: Record<string, number> = {};
const headcountBand: Record<string, number> = {};
const archetypeCount: Record<string, number> = {};
const qualityCount: Record<string, number> = {};
const weekday: Record<string, number> = {};
const hourET: Record<string, number> = {};
const scores: number[] = [];
const scoresByTrack: Record<string, number[]> = {};
const visibilityGaps: number[] = [];
const dimensionScores: Record<string, number[]> = {};
const leverValues: number[] = [];
const execEmails = new Set<string>();

const band = (n: number | undefined, edges: number[], labels: string[]) => {
  if (n == null || Number.isNaN(n)) return 'unknown';
  for (let i = 0; i < edges.length; i++) if (n < edges[i]) return labels[i];
  return labels[labels.length - 1];
};

for (const s of real) {
  inc(byStatus, s.status);
  const p = s.companyProfile || ({} as any);
  const responses = s.responses || [];
  if (responses.length > 0) answeredOne++;
  if (s.completedAt || ['completed', 'report_generated', 'paid'].includes(s.status)) completed++;
  if (s.reportGeneratedAt || ['report_generated', 'paid'].includes(s.status)) reportGenerated++;
  if (s.reportUnlockedAt) unlocked++;
  if (s.paidAt || s.status === 'paid') paid++;
  if (p.executiveEmail) execEmails.add(String(p.executiveEmail).toLowerCase());

  const track = s.track || (p.aiMaturity ? getQuestionsForSession(p.industry, p.aiMaturity).track : 'performance');
  inc(trackCount, track);
  inc(maturityCount, p.aiMaturity || 'unanswered');
  inc(industryCount, p.industryDisplayLabel || p.industry);
  inc(revenueBand, band(p.revenue, [5e6, 25e6, 100e6, 500e6], ['<$5M', '$5M-25M', '$25M-100M', '$100M-500M', '$500M+']));
  inc(headcountBand, band(p.employeeCount, [50, 250, 1000, 5000], ['<50', '50-249', '250-999', '1k-5k', '5k+']));

  const created = new Date(s.createdAt);
  const et = new Date(created.toLocaleString('en-US', { timeZone: 'America/New_York' }));
  inc(weekday, ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][et.getDay()]);
  inc(hourET, String(et.getHours()).padStart(2, '0'));

  const cm = minutesBetween(s.createdAt, s.completedAt);
  if (cm != null && cm > 0 && cm < 240) completionMinutes.push(cm);

  let served: ReturnType<typeof getQuestionsForSession>['questions'] | null = null;
  try { served = getQuestionsForSession(p.industry, p.aiMaturity).questions; } catch { served = null; }

  if (s.status === 'in_progress' && served) {
    const q = served[s.currentQuestionIndex];
    inc(dropOffByQuestion, q ? q.id : `index:${s.currentQuestionIndex}`);
  }
  for (const r of responses) {
    if (r.durationMs && r.durationMs > 0 && r.durationMs < 600_000) perQuestionMs.push(r.durationMs);
    inc(dontKnowSeen, r.questionId);
    if (isDontKnowResponse(r.questionId, r.selectedOptionIndex)) inc(dontKnowHit, r.questionId);
  }

  const d = s.diagnosticResult;
  if (d?.overallScore != null) {
    scores.push(d.overallScore);
    (scoresByTrack[track] = scoresByTrack[track] || []).push(d.overallScore);
    if (d.archetype?.name) inc(archetypeCount, d.archetype.name);
    if (d.responseQuality?.qualityGrade) inc(qualityCount, d.responseQuality.qualityGrade);
    const gap = (d.visibilityGap as any)?.count ?? (d.visibilityGap as any)?.total;
    if (typeof gap === 'number') visibilityGaps.push(gap);
    for (const ds of d.dimensionScores || []) (dimensionScores[ds.dimension] = dimensionScores[ds.dimension] || []).push(ds.normalizedScore);
    const lever = d.sensitivityAnalysis?.topImpactQuestions?.[0]?.annualValueDelta;
    if (typeof lever === 'number' && lever > 0) leverValues.push(lever);
  }
}

const dontKnowRate = Object.keys(dontKnowSeen)
  .map((id) => ({ id, asked: dontKnowSeen[id], dontKnow: dontKnowHit[id] || 0, rate: pct(dontKnowHit[id] || 0, dontKnowSeen[id]), text: shortText(id) }))
  .filter((x) => x.asked >= 3)
  .sort((a, b) => (b.rate || 0) - (a.rate || 0))
  .slice(0, 12);

const snapshot = {
  generatedAt: new Date().toISOString(),
  window: { days, since: new Date(since).toISOString() },
  totals: { sessionsEver: totalEver, inWindow: sessions.length, internalExcluded: internal.length, analyzed: real.length },
  funnel: {
    started: real.length,
    answeredAtLeastOne: answeredOne,
    completed,
    reportGenerated,
    reportUnlocked: unlocked,
    paid,
    uniqueExecEmails: execEmails.size,
    rates: {
      startToFirstAnswer: pct(answeredOne, real.length),
      firstAnswerToComplete: pct(completed, answeredOne),
      startToComplete: pct(completed, real.length),
      completeToReport: pct(reportGenerated, completed),
      reportToUnlock: pct(unlocked, reportGenerated),
    },
  },
  byStatus,
  timing: {
    medianCompletionMinutes: median(completionMinutes),
    completionMinutes: quartiles(completionMinutes),
    medianSecondsPerQuestion: perQuestionMs.length ? +((median(perQuestionMs) as number) / 1000).toFixed(1) : null,
    startsByWeekday: weekday,
    startsByHourET: Object.fromEntries(Object.entries(hourET).sort()),
  },
  tracks: trackCount,
  maturity: maturityCount,
  dropOff: sortDesc(dropOffByQuestion).slice(0, 10).map(([id, n]) => ({ id, abandoned: n, text: shortText(id) })),
  dontKnow: dontKnowRate,
  scores: {
    overall: quartiles(scores),
    n: scores.length,
    marketAverageReference: config.marketAverageScore,
    byTrack: Object.fromEntries(Object.entries(scoresByTrack).map(([k, v]) => [k, { n: v.length, median: median(v) }])),
    dimensionsMedian: Object.fromEntries(Object.entries(dimensionScores).map(([k, v]) => [k, median(v)])),
    visibilityGapMean: visibilityGaps.length ? +(visibilityGaps.reduce((a, b) => a + b, 0) / visibilityGaps.length).toFixed(1) : null,
    leverValueMedianUsd: median(leverValues),
    archetypes: sortDesc(archetypeCount),
    responseQuality: qualityCount,
  },
  audience: {
    industries: sortDesc(industryCount).slice(0, 12),
    revenueBands: revenueBand,
    headcountBands: headcountBand,
  },
};

// --- compare with previous snapshot -----------------------------------------
const snapDir = new URL('evolution/snapshots/', root);
let previous: any = null;
let previousName: string | null = null;
if (existsSync(snapDir)) {
  const files = readdirSync(snapDir).filter((f) => f.endsWith('.json')).sort();
  const today = new Date().toISOString().slice(0, 10);
  const prior = files.filter((f) => !f.startsWith(today));
  if (prior.length) {
    previousName = prior[prior.length - 1];
    previous = JSON.parse(readFileSync(new URL(previousName, snapDir), 'utf8'));
  }
}
const delta = (cur: number | null, prev: number | null | undefined) =>
  cur == null || prev == null ? null : +(cur - prev).toFixed(1);
const comparison = previous
  ? {
      against: previousName,
      started: delta(snapshot.funnel.started, previous.funnel?.started),
      completed: delta(snapshot.funnel.completed, previous.funnel?.completed),
      startToCompleteRatePts: delta(snapshot.funnel.rates.startToComplete, previous.funnel?.rates?.startToComplete),
      reportToUnlockRatePts: delta(snapshot.funnel.rates.reportToUnlock, previous.funnel?.rates?.reportToUnlock),
      medianCompletionMinutes: delta(snapshot.timing.medianCompletionMinutes, previous.timing?.medianCompletionMinutes),
      medianScore: delta(snapshot.scores.overall?.p50 ?? null, previous.scores?.overall?.p50),
    }
  : null;

if (save) {
  mkdirSync(snapDir, { recursive: true });
  const file = new URL(`${new Date().toISOString().slice(0, 10)}.json`, snapDir);
  writeFileSync(file, JSON.stringify({ ...snapshot, comparison }, null, 2));
}

// --- print -------------------------------------------------------------------
if (jsonOnly) {
  console.log(JSON.stringify({ ...snapshot, comparison }, null, 2));
} else {
  const f = snapshot.funnel;
  console.log(`DIAGNOSTIC METRICS, last ${days} days (since ${snapshot.window.since.slice(0, 10)})`);
  console.log(`Sessions ever: ${totalEver}. In window: ${sessions.length}. Internal tests excluded: ${internal.length}. Analyzed: ${real.length}.\n`);
  console.log('FUNNEL');
  console.log(`  started ${f.started} -> answered one ${f.answeredAtLeastOne} (${f.rates.startToFirstAnswer}%) -> completed ${f.completed} (${f.rates.startToComplete}% of starts) -> report ${f.reportGenerated} -> unlocked with email ${f.reportUnlocked} (${f.rates.reportToUnlock}% of reports). Unique exec emails: ${f.uniqueExecEmails}.`);
  console.log(`  status mix: ${JSON.stringify(byStatus)}`);
  console.log(`  median completion: ${snapshot.timing.medianCompletionMinutes} min; median per question: ${snapshot.timing.medianSecondsPerQuestion}s`);
  console.log(`  tracks: ${JSON.stringify(trackCount)}; maturity: ${JSON.stringify(maturityCount)}`);
  console.log(`  starts by weekday: ${JSON.stringify(weekday)}`);
  console.log('\nDROP-OFF (in-progress sessions parked on this question)');
  for (const d of snapshot.dropOff) console.log(`  ${d.abandoned}x  ${d.id}  ${d.text}`);
  if (!snapshot.dropOff.length) console.log('  none');
  console.log('\nDON\'T-KNOW RATE (asked >= 3 times)');
  for (const d of dontKnowRate) console.log(`  ${d.rate}%  (${d.dontKnow}/${d.asked})  ${d.id}  ${d.text}`);
  if (!dontKnowRate.length) console.log('  not enough answers yet');
  console.log('\nSCORES');
  console.log(`  n=${snapshot.scores.n} overall ${JSON.stringify(snapshot.scores.overall)} (market reference ${config.marketAverageScore})`);
  console.log(`  by track ${JSON.stringify(snapshot.scores.byTrack)}`);
  console.log(`  dimension medians ${JSON.stringify(snapshot.scores.dimensionsMedian)}`);
  console.log(`  visibility gap mean ${snapshot.scores.visibilityGapMean}; lever median $${snapshot.scores.leverValueMedianUsd}`);
  console.log(`  archetypes ${JSON.stringify(snapshot.scores.archetypes)}`);
  console.log(`  response quality ${JSON.stringify(qualityCount)}`);
  console.log('\nAUDIENCE');
  console.log(`  industries ${JSON.stringify(snapshot.audience.industries)}`);
  console.log(`  revenue ${JSON.stringify(revenueBand)}; headcount ${JSON.stringify(headcountBand)}`);
  if (comparison) {
    console.log(`\nCHANGE SINCE ${comparison.against}`);
    console.log(`  ${JSON.stringify(comparison)}`);
  } else {
    console.log('\nNo previous snapshot to compare against.');
  }
  if (save) console.log(`\nSnapshot saved to evolution/snapshots/${new Date().toISOString().slice(0, 10)}.json`);
}
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
