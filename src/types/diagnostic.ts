// =============================================================================
// RLK AI Diagnostic. Core Diagnostic Types
// =============================================================================

export type Dimension =
  | 'adoption_behavior'
  | 'authority_structure'
  | 'workflow_integration'
  | 'decision_velocity'
  | 'economic_translation';

// Where the organization is with AI today. Captured by the sorting question
// at the start of intake; routes the respondent to a question track.
export type AIMaturity =
  | 'not_started'
  | 'exploring'
  | 'piloting'
  | 'in_production'
  | 'scaled';

// readiness = pre-AI organizational readiness bank (R-* questions)
// performance = the active-AI bank (survivors of the original 61)
export type AssessmentTrack = 'readiness' | 'performance';

export interface AnswerOption {
  text: string;
  score: number; // 0-5
  // "I don't know" answers are excluded from scoring and counted as a
  // visibility gap, which is itself a diagnostic finding. Never penalized.
  dontKnow?: boolean;
}

// A verified market statistic shown after the respondent answers, so the
// assessment teaches at every step. See lib/diagnostic/benchmarks.ts.
export interface QuestionBenchmark {
  stat: string;
  source: string;
}

export interface DiagnosticQuestion {
  id: string;
  dimension: Dimension;
  text: string;
  subtext?: string; // Clarifying context for respondent
  options: AnswerOption[];
  weight: number; // Base weight (1.0 = normal, can be adjusted by customization)
  tags: string[]; // For customization matching (e.g., 'governance', 'financial')
  industryExamples?: Partial<Record<Industry, string>>; // Industry-specific subtext
  benchmark?: QuestionBenchmark; // Injected at serve time by the router
}

export interface CompanyProfile {
  companyName: string;
  ticker?: string; // Stock ticker (e.g., "AAPL") for public company research
  websiteUrl?: string; // Company website for research targeting
  industry: Industry;
  industryDisplayLabel?: string; // The user-selected MCC sub-industry label
  subIndustry?: string;
  revenue: number; // Annual revenue in USD
  employeeCount: number;
  publicOrPrivate: 'public' | 'private';
  regulatoryIntensity: 'low' | 'moderate' | 'high' | 'very_high';
  primaryAIUseCases: string[]; // e.g., ['claims', 'underwriting', 'customer_service']
  // Sorting-question answer. Optional for backward compatibility with
  // sessions created before the two-track redesign (treated as performance).
  aiMaturity?: AIMaturity;
  executiveName?: string;
  executiveTitle?: string;
  executiveEmail?: string;
}

export type Industry =
  // Financial Services
  | 'insurance'
  | 'banking'
  | 'capital_markets'
  | 'asset_wealth_management'
  | 'investment_banking'
  | 'private_equity'
  | 'venture_capital'
  | 'hedge_funds'
  | 'fintech_payments'
  // Healthcare & Life Sciences
  | 'healthcare_providers'
  | 'healthcare_payers'
  | 'healthcare_services'
  | 'life_sciences_pharma'
  // Consumer & Retail
  | 'retail'
  | 'ecommerce_digital'
  | 'cpg'
  | 'dtc'
  | 'food_beverage'
  // Industrial & Energy
  | 'manufacturing_discrete'
  | 'manufacturing_process'
  | 'automotive'
  | 'aerospace_defense'
  | 'energy_oil_gas'
  | 'utilities'
  | 'chemicals_materials'
  | 'industrial_services'
  // Technology
  | 'software_saas'
  | 'it_services'
  | 'hardware_electronics'
  // Infrastructure & Logistics
  | 'transportation'
  | 'shipping_logistics'
  | 'infrastructure_transport'
  | 'construction_engineering'
  | 'real_estate_commercial'
  | 'real_estate_residential'
  // Media & Telecom
  | 'telecommunications'
  | 'media_entertainment'
  // Public Sector & Non-Profit
  | 'government_federal'
  | 'government_state_local'
  | 'defense_contractors'
  | 'nonprofit_ngo'
  // Professional Services
  | 'consulting_services'
  | 'legal_services'
  | 'accounting_audit';

export interface AssessmentResponse {
  questionId: string;
  selectedOptionIndex: number;
  score: number;
  durationMs?: number; // time spent on this question
}

export interface ResponseQualityMetrics {
  totalDurationMs: number;
  averageQuestionTimeMs: number;
  fastResponseCount: number; // < 3 seconds
  straightLineDetected: boolean; // same answer 10+ times in a row
  qualityGrade: 'high' | 'acceptable' | 'low' | 'suspect';
}

export interface ConsistencyFlag {
  questionPairIds: [string, string];
  type: 'contradiction' | 'unlikely';
  severity: 'high' | 'moderate';
  explanation: string;
}

export interface DimensionScore {
  dimension: Dimension;
  rawScore: number;
  normalizedScore: number; // 0-100
  questionCount: number;
  maxPossible: number;
}

export interface CompositeIndex {
  name: string;
  slug: 'authority_friction' | 'decision_velocity' | 'economic_translation';
  score: number; // 0-100
  components: { questionId: string; weight: number; score: number }[];
  interpretation: string;
}

export type StageNumber = 1 | 2 | 3 | 4 | 5;

export interface StageClassification {
  primaryStage: StageNumber;
  stageName: string;
  stageDescription: string;
  dimensionStages: Record<Dimension, StageNumber>;
  mixedStageNarrative: string;
  confidence: number; // 0-1, lower when dimensions diverge significantly
  confidenceFactors?: Record<string, number>;
}

export interface EconomicSource {
  name: string;
  metric: string;
  year: number;
  url?: string;
}

export interface EconomicEstimate {
  productivityPotentialPercent: number; // 10-35%
  currentCapturePercent: number;
  /** Raw base rate from the industry-group × stage matrix (e.g. 0.25 = 25%) */
  captureRateBase: number;
  /** Diagnostic modifier multiplier (e.g. 1.077) */
  captureRateModifier: number;
  /** Industry capture group key (e.g. "professional_services") */
  captureRateGroup: string;
  unrealizedValueLow: number;
  unrealizedValueHigh: number;
  annualWastedHours: number;
  costPerEmployee: number;
  industryBenchmark: string;
  warnings?: string[];
  sources?: EconomicSource[];
}

// A named, memorable pattern computed from the shape of the five dimension
// scores. The phrase a leader repeats when they describe their result.
export interface Archetype {
  key: string;
  name: string;
  line: string; // one-sentence identity
  description: string; // one short paragraph
}

// Count of "I don't know" answers. A cluster of these is a visibility gap:
// the organization cannot see parts of its own operation. Reported as a
// finding, never as a penalty.
export interface VisibilityGap {
  total: number;
  byDimension: Partial<Record<Dimension, number>>;
  questionIds: string[];
}

export interface DiagnosticResult {
  id: string;
  completedAt: string;
  companyProfile: CompanyProfile;
  responses: AssessmentResponse[];
  dimensionScores: DimensionScore[];
  compositeIndices: CompositeIndex[];
  stageClassification: StageClassification;
  economicEstimate: EconomicEstimate;
  overallScore: number; // 0-100 composite
  track?: AssessmentTrack; // which question bank produced this result
  archetype?: Archetype;
  visibilityGap?: VisibilityGap;
  responseQuality?: ResponseQualityMetrics;
  consistencyFlags?: ConsistencyFlag[];
  researchAlignment?: string; // Narrative from research-scoring integration
  sensitivityAnalysis?: SensitivityResult;
}

export interface SensitivityItem {
  questionId: string;
  questionText: string;
  dimension: string;
  currentScore: number;
  hypotheticalScore: number;
  overallDelta: number;
  stageDelta: number;
  dimensionDelta: number;
  // Estimated annual dollars moved from unrealized to captured if this one
  // answer improved a single step. Computed for the top items only.
  annualValueDelta?: number;
}

export interface SensitivityResult {
  topImpactQuestions: SensitivityItem[];
  highestLeverageDimension: string;
  averageDelta: number;
}

export interface ReportSection {
  title: string;
  slug: string;
  content: string; // AI-generated markdown
}

export interface CompetitorPosition {
  label: string;
  capability: number;
  readiness: number;
  rationale: string;
}

export interface GeneratedReport {
  id: string;
  diagnosticResultId: string;
  generatedAt: string;
  sections: ReportSection[];
  companyProfile: CompanyProfile;
  stageClassification: StageClassification;
  economicEstimate: EconomicEstimate;
  competitorPositions?: CompetitorPosition[];
}

// Assessment session tracking
export interface AssessmentSession {
  id: string;
  createdAt: string;
  // Write-once state-transition timestamps. Used for funnel analytics.
  completedAt?: string;        // first time status became "completed"
  reportGeneratedAt?: string;  // first time status became "report_generated"
  reportUnlockedAt?: string;   // first time the user entered email to view the report
  paidAt?: string;             // first time status became "paid"
  lastUpdatedAt?: string;      // updated on every write
  companyProfile: CompanyProfile;
  responses: AssessmentResponse[];
  currentQuestionIndex: number;
  track?: AssessmentTrack; // derived from companyProfile.aiMaturity at start
  status: 'intake' | 'in_progress' | 'completed' | 'report_generated' | 'paid';
  diagnosticResult?: DiagnosticResult;
  generatedReport?: GeneratedReport;
  paymentId?: string;
}
