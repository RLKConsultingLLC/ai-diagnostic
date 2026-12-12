// =============================================================================
// RLK AI Diagnostic. Sensitivity Analysis
// =============================================================================
// For each question, hypothetically increases the score by +1 and re-runs the
// scoring pipeline to measure the delta. Returns the top 10 highest-impact
// questions. "which answers have the most leverage on the overall result?"
// =============================================================================

import type {
  AssessmentResponse,
  CompanyProfile,
  DimensionScore,
  SensitivityItem,
  SensitivityResult,
} from '@/types/diagnostic';
import { computeDimensionScores, computeAllIndices, computeOverallScore } from './scoring';
import { classifyStage } from './stages';
import { computeEconomicEstimate } from './economic';
import { QUESTION_BY_ID, isDontKnowResponse } from './questions-index';

export function computeSensitivityAnalysis(
  responses: AssessmentResponse[],
  profile: CompanyProfile
): SensitivityResult {
  // Compute baseline scores
  const baselineDimScores = computeDimensionScores(responses, profile);
  const baselineIndices = computeAllIndices(responses);
  const baselineOverall = computeOverallScore(baselineDimScores);
  const baselineStage = classifyStage(baselineDimScores, baselineIndices);

  const items: SensitivityItem[] = [];

  for (const response of responses) {
    const question = QUESTION_BY_ID.get(response.questionId);
    if (!question) continue;

    // Don't-know answers are a visibility gap, not a lever. The report
    // addresses them separately; hypothesizing an answer the respondent
    // could not give would be fiction.
    if (isDontKnowResponse(response.questionId, response.selectedOptionIndex)) continue;

    // Real answer options only (excludes any stored don't-know option)
    const realOptions = question.options.filter((o) => !o.dontKnow);

    // Max score is 5. skip if already at max
    const maxOption = Math.max(...realOptions.map((o) => o.score));
    if (response.score >= maxOption) continue;

    // Find the next higher score option
    const availableScores = realOptions
      .map((o) => o.score)
      .filter((s) => s > response.score)
      .sort((a, b) => a - b);
    if (availableScores.length === 0) continue;

    const hypotheticalScore = availableScores[0];

    // Create modified responses with this question scored +1 step
    const modifiedResponses = responses.map((r) =>
      r.questionId === response.questionId
        ? { ...r, score: hypotheticalScore }
        : r
    );

    // Re-run scoring pipeline
    const modDimScores = computeDimensionScores(modifiedResponses, profile);
    const modIndices = computeAllIndices(modifiedResponses);
    const modOverall = computeOverallScore(modDimScores);
    const modStage = classifyStage(modDimScores, modIndices);

    // Compute dimension delta
    const baseDim = baselineDimScores.find(
      (d) => d.dimension === question.dimension
    ) as DimensionScore;
    const modDim = modDimScores.find(
      (d) => d.dimension === question.dimension
    ) as DimensionScore;

    items.push({
      questionId: response.questionId,
      questionText: question.text,
      dimension: question.dimension,
      currentScore: response.score,
      hypotheticalScore,
      overallDelta: Math.round((modOverall - baselineOverall) * 100) / 100,
      stageDelta: modStage.primaryStage - baselineStage.primaryStage,
      dimensionDelta: modDim.normalizedScore - baseDim.normalizedScore,
    });
  }

  // Sort by overall delta descending, take top 10
  items.sort((a, b) => b.overallDelta - a.overallDelta);
  const topImpactQuestions = items.slice(0, 10);

  // Price the top 3 levers in dollars: rerun the economic model with the
  // hypothetical answer and measure how much value moves from unrealized to
  // captured. Conservative by construction (midpoint to midpoint, floored
  // at zero, and revenue caps apply to both sides).
  const baselineEcon = computeEconomicEstimate(profile, baselineStage, baselineDimScores);
  const baselineUnrealizedMid =
    (baselineEcon.unrealizedValueLow + baselineEcon.unrealizedValueHigh) / 2;

  for (const item of topImpactQuestions.slice(0, 3)) {
    const modifiedResponses = responses.map((r) =>
      r.questionId === item.questionId ? { ...r, score: item.hypotheticalScore } : r
    );
    const modDimScores = computeDimensionScores(modifiedResponses, profile);
    const modStage = classifyStage(modDimScores, computeAllIndices(modifiedResponses));
    const modEcon = computeEconomicEstimate(profile, modStage, modDimScores);
    const modUnrealizedMid = (modEcon.unrealizedValueLow + modEcon.unrealizedValueHigh) / 2;
    item.annualValueDelta = Math.max(0, Math.round(baselineUnrealizedMid - modUnrealizedMid));
  }

  // Find which dimension has the most leverage
  const dimensionDeltas: Record<string, number> = {};
  for (const item of items) {
    dimensionDeltas[item.dimension] =
      (dimensionDeltas[item.dimension] || 0) + item.overallDelta;
  }
  const highestLeverageDimension =
    Object.entries(dimensionDeltas).sort(([, a], [, b]) => b - a)[0]?.[0] ||
    'adoption_behavior';

  const averageDelta =
    items.length > 0
      ? Math.round(
          (items.reduce((sum, i) => sum + i.overallDelta, 0) / items.length) *
            100
        ) / 100
      : 0;

  return {
    topImpactQuestions,
    highestLeverageDimension,
    averageDelta,
  };
}
