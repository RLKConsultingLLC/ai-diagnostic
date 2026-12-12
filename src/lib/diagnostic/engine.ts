// =============================================================================
// RLK AI Diagnostic. Diagnostic Engine Orchestrator
// =============================================================================
// Main entry point that runs the full diagnostic pipeline:
//   responses → dimension scores → indices → stage → economics → result
// =============================================================================

import { v4 as uuidv4 } from 'uuid';
import {
  AssessmentResponse,
  AssessmentTrack,
  CompanyProfile,
  DiagnosticResult,
} from '@/types/diagnostic';
import {
  computeDimensionScores,
  computeAllIndices,
  computeOverallScore,
  computeVisibilityGap,
} from './scoring';
import { classifyStage } from './stages';
import { computeEconomicEstimate } from './economic';
import { assessResponseQuality } from './quality';
import { checkConsistency } from './consistency';
import { computeSensitivityAnalysis } from './sensitivity';
import { computeArchetype } from './archetypes';
import { getTrackQuestions, trackForMaturity } from './question-router';

export function runDiagnostic(
  responses: AssessmentResponse[],
  profile: CompanyProfile,
  trackOverride?: AssessmentTrack
): DiagnosticResult {
  // Track: explicit override (from the session) wins, then the profile's
  // maturity answer, then performance (the pre-redesign default).
  const track: AssessmentTrack =
    trackOverride ??
    (profile.aiMaturity ? trackForMaturity(profile.aiMaturity) : 'performance');

  // Step 1: Assess response quality and consistency
  const responseQuality = assessResponseQuality(responses);
  const consistencyFlags = checkConsistency(responses);

  // Step 2: Visibility gap. don't-know answers counted as a finding
  const visibilityGap = computeVisibilityGap(responses);

  // Step 3: Compute dimension scores (industry-weighted, don't-know excluded)
  const dimensionScores = computeDimensionScores(responses, profile);

  // Step 4: Compute composite indices (cross-dimension)
  const compositeIndices = computeAllIndices(responses);

  // Step 5: Classify stage (uses dimensions + indices + quality signals)
  const stageClassification = classifyStage(dimensionScores, compositeIndices, {
    qualityMetrics: responseQuality,
    consistencyFlags,
    totalQuestions: getTrackQuestions(track).length,
    answeredQuestions: responses.length,
  });

  // Step 6: Compute economic estimate
  const economicEstimate = computeEconomicEstimate(profile, stageClassification, dimensionScores);

  // Step 7: Compute overall score
  const overallScore = computeOverallScore(dimensionScores);

  // Step 8: Sensitivity analysis. which questions have the most leverage?
  const sensitivityAnalysis = computeSensitivityAnalysis(responses, profile);

  // Step 9: Name the pattern. the archetype leaders will actually repeat
  const archetype = computeArchetype(dimensionScores, visibilityGap);

  return {
    id: uuidv4(),
    completedAt: new Date().toISOString(),
    companyProfile: profile,
    responses,
    dimensionScores,
    compositeIndices,
    stageClassification,
    economicEstimate,
    overallScore,
    track,
    archetype,
    visibilityGap,
    responseQuality,
    consistencyFlags,
    sensitivityAnalysis,
  };
}
