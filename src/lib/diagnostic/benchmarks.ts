// =============================================================================
// RLK AI Diagnostic. Benchmark Library
// =============================================================================
// Verified market statistics shown to respondents during the assessment and
// woven into the report. Every entry carries its source so the diagnostic
// teaches something credible at every step.
//
// Sources verified July 2026:
//   - MIT NANDA, "The GenAI Divide: State of AI in Business," 2025
//   - McKinsey & Company, "The State of AI," 2025
//   - BCG, "AI at Work: Momentum Builds, but Gaps Remain," 2025
//   - Cisco AI Readiness Index, 2025
//   - IDC / Lenovo enterprise AI research, 2025
//   - Gartner generative AI predictions, 2025
//   - ServiceNow Enterprise AI Maturity Index, 2025
//   - S&P Global Market Intelligence, 2025
//   - RAND Corporation, "Why AI Projects Fail," 2025
// =============================================================================

export interface BenchmarkFact {
  /** The stat, written to be read aloud. Plain language, one sentence. */
  stat: string;
  /** Attribution shown under the stat. */
  source: string;
}

// ---------------------------------------------------------------------------
// Question-level benchmarks, keyed by question id.
// Shown to the respondent immediately after they answer that question.
// ---------------------------------------------------------------------------

export const QUESTION_BENCHMARKS: Record<string, BenchmarkFact> = {
  // ---- Performance track (survivors of the original bank) ----
  'AB-01': {
    stat: 'Regular AI use among frontline employees has stalled at 51%, while more than three quarters of leaders use it weekly. The gap is organizational, not technical.',
    source: 'BCG, AI at Work, 2025',
  },
  'AB-02': {
    stat: 'Only 25% of frontline employees say their leaders give them enough guidance on AI.',
    source: 'BCG, AI at Work, 2025',
  },
  'AB-05': {
    stat: '88% of organizations now use AI in at least one function. Fewer than half can point to any profit impact from it.',
    source: 'McKinsey, The State of AI, 2025',
  },
  'AB-12': {
    stat: 'Employee optimism about AI jumps from 15% to 55% when leadership visibly supports it.',
    source: 'BCG, AI at Work, 2025',
  },
  'AS-01': {
    stat: 'Only 24% of companies have AI guardrails and governance in place. Among the most AI-ready companies, 84% do.',
    source: 'Cisco AI Readiness Index, 2025',
  },
  'AS-02': {
    stat: 'CEO oversight of AI governance is the single factor most correlated with AI reaching the bottom line. 28% of companies have it.',
    source: 'McKinsey, The State of AI, 2025',
  },
  'AS-03': {
    stat: '42% of companies abandoned most of their AI initiatives in 2025, up from 17% the year before. Cost and unclear value led the reasons.',
    source: 'S&P Global Market Intelligence, 2025',
  },
  'AS-05': {
    stat: 'Governance is where the gap between AI leaders and everyone else is widest: 84% of Pacesetters have guardrails in place versus 24% of the rest.',
    source: 'Cisco AI Readiness Index, 2025',
  },
  'AS-10': {
    stat: '93% of the most AI-ready companies keep their data centralized and governed. Among everyone else, 35% do.',
    source: 'Cisco AI Readiness Index, 2025',
  },
  'WI-01': {
    stat: 'Gartner attributes 85% of AI project failures to data and integration problems, not to the models.',
    source: 'Gartner, 2025',
  },
  'WI-02': {
    stat: 'Redesigning workflows around AI has the biggest effect on profit impact of any factor tested. Only 21% of companies have redesigned even one.',
    source: 'McKinsey, The State of AI, 2025',
  },
  'WI-03': {
    stat: '93% of the most AI-ready companies have centralized, governed data. That single trait separates them more than any tool choice.',
    source: 'Cisco AI Readiness Index, 2025',
  },
  'WI-05': {
    stat: '77% of AI Pacesetters have use cases live in production. The global average is 18%.',
    source: 'Cisco AI Readiness Index, 2025',
  },
  'DV-01': {
    stat: 'For every 33 AI proofs-of-concept enterprises start, only 4 reach production.',
    source: 'IDC / Lenovo, 2025',
  },
  'DV-02': {
    stat: 'The most AI-ready companies are four times more likely to move pilots into production.',
    source: 'Cisco AI Readiness Index, 2025',
  },
  'DV-05': {
    stat: '88% of enterprise AI pilots never clear the threshold into production. Slow procurement is one of the quiet killers.',
    source: 'IDC, 2025',
  },
  'DV-09': {
    stat: '50% of generative AI pilots are now abandoned after proof of concept, up from 30% a year earlier. Fast, deliberate kills beat slow fades.',
    source: 'Gartner, 2025',
  },
  'DV-11': {
    stat: 'AI tools bought from vendors reach production about twice as often as tools built in-house: 67% versus 33%.',
    source: 'MIT NANDA, State of AI in Business, 2025',
  },
  'ET-01': {
    stat: 'Fewer than 20% of companies track KPIs for their generative AI work. Value capture follows measurement.',
    source: 'McKinsey, The State of AI, 2025',
  },
  'ET-02': {
    stat: '95% of enterprise AI pilots produce no measurable P&L return. Recovered time that is never redeployed is where much of it evaporates.',
    source: 'MIT NANDA, State of AI in Business, 2025',
  },
  'ET-04': {
    stat: 'About 39% of AI-using companies report any enterprise profit impact. Only 6% attribute more than 5% of EBIT to it.',
    source: 'McKinsey, The State of AI, 2025',
  },
  'ET-12': {
    stat: 'The average enterprise scored 35 out of 100 on AI maturity in 2025, and the score fell nine points year over year. Standing still is moving backward.',
    source: 'ServiceNow Enterprise AI Maturity Index, 2025',
  },

  // ---- Readiness track ----
  'R-AB-01': {
    stat: 'Regular AI use among frontline employees has stalled at 51% across companies. How your last rollout went is the best predictor of how your first AI rollout will go.',
    source: 'BCG, AI at Work, 2025',
  },
  'R-AB-02': {
    stat: 'Leaders and managers use AI at three times the rate they give guidance for it. Quiet experimentation is already happening in most companies.',
    source: 'BCG, AI at Work, 2025',
  },
  'R-AB-03': {
    stat: 'Employee optimism about AI jumps from 15% to 55% when leadership visibly supports it.',
    source: 'BCG, AI at Work, 2025',
  },
  'R-AB-04': {
    stat: 'Workflow redesign is the single biggest driver of AI profit impact, and only 21% of companies have done any.',
    source: 'McKinsey, The State of AI, 2025',
  },
  'R-AB-05': {
    stat: '90% of the most AI-ready companies build AI skills in-house. Among everyone else, 30% do.',
    source: 'Cisco AI Readiness Index, 2025',
  },
  'R-AS-01': {
    stat: 'Only 24% of companies have guardrails that let teams start small safely. Among the most AI-ready, 84% do.',
    source: 'Cisco AI Readiness Index, 2025',
  },
  'R-AS-02': {
    stat: 'Named senior ownership of AI is the factor most correlated with it reaching the bottom line. Only 28% of companies have CEO-level oversight.',
    source: 'McKinsey, The State of AI, 2025',
  },
  'R-AS-03': {
    stat: '42% of companies abandoned most of their AI initiatives in 2025. Budgets that cannot move mid-year are a common cause of the slow fade.',
    source: 'S&P Global Market Intelligence, 2025',
  },
  'R-AS-04': {
    stat: 'Governance readiness shows the widest gap between AI leaders and everyone else: 84% versus 24%.',
    source: 'Cisco AI Readiness Index, 2025',
  },
  'R-AS-05': {
    stat: '93% of the most AI-ready companies keep data centralized and accessible. Among the rest, 35% do.',
    source: 'Cisco AI Readiness Index, 2025',
  },
  'R-WI-01': {
    stat: 'You cannot redesign what you have not mapped. Workflow redesign is the top driver of AI profit impact, and only 21% of companies have done it.',
    source: 'McKinsey, The State of AI, 2025',
  },
  'R-WI-02': {
    stat: 'Gartner attributes 85% of AI project failures to data and integration problems, not to the models.',
    source: 'Gartner, 2025',
  },
  'R-WI-03': {
    stat: 'Fewer than 20% of companies can name a baseline number for the work they want AI to improve.',
    source: 'McKinsey, The State of AI, 2025',
  },
  'R-WI-04': {
    stat: 'Adoption follows leadership: employee sentiment toward change jumps from 15% positive to 55% when leaders visibly own it.',
    source: 'BCG, AI at Work, 2025',
  },
  'R-DV-01': {
    stat: 'For every 33 AI proofs-of-concept enterprises start, only 4 reach production. Speed of the first step is a leading indicator.',
    source: 'IDC / Lenovo, 2025',
  },
  'R-DV-02': {
    stat: '50% of generative AI pilots are abandoned after proof of concept. The companies that decide fast lose far less than the ones that fade slowly.',
    source: 'Gartner, 2025',
  },
  'R-DV-03': {
    stat: 'The most AI-ready companies move pilots into production four times more often. Procurement speed is part of how.',
    source: 'Cisco AI Readiness Index, 2025',
  },
  'R-DV-04': {
    stat: 'Average enterprise AI maturity scored 35 of 100 in 2025 and fell nine points in a year. The market moves faster than most organizations adapt.',
    source: 'ServiceNow Enterprise AI Maturity Index, 2025',
  },
  'R-ET-01': {
    stat: 'Fewer than 20% of companies track KPIs for their AI work. The ones that know their numbers first capture the value first.',
    source: 'McKinsey, The State of AI, 2025',
  },
  'R-ET-02': {
    stat: 'About 39% of AI-using companies see any profit impact, and only 6% see a material one. Measurement discipline is the dividing line.',
    source: 'McKinsey, The State of AI, 2025',
  },
  'R-ET-03': {
    stat: '95% of enterprise AI pilots produce no measurable P&L return. Time saved that is never redeployed simply disappears.',
    source: 'MIT NANDA, State of AI in Business, 2025',
  },
  'R-ET-04': {
    stat: 'Senior financial oversight of AI is the factor most correlated with bottom-line impact.',
    source: 'McKinsey, The State of AI, 2025',
  },
};

// ---------------------------------------------------------------------------
// Report-level benchmark narratives, grouped for the generation prompts.
// ---------------------------------------------------------------------------

export const REPORT_BENCHMARKS: { theme: string; facts: BenchmarkFact[] }[] = [
  {
    theme: 'The market picture',
    facts: [
      { stat: '88% of organizations use AI in at least one function, but only about 39% report any enterprise-level profit impact, and only 6% attribute more than 5% of EBIT to it.', source: 'McKinsey, The State of AI, 2025' },
      { stat: '95% of enterprise generative AI pilots produce no measurable P&L return.', source: 'MIT NANDA, 2025' },
      { stat: 'Only 13% of companies qualify as fully AI-ready Pacesetters. They are 4x more likely to reach production and 50% more likely to see measurable value.', source: 'Cisco AI Readiness Index, 2025' },
      { stat: 'Average enterprise AI maturity fell nine points year over year to 35 of 100.', source: 'ServiceNow Enterprise AI Maturity Index, 2025' },
    ],
  },
  {
    theme: 'Why efforts fail',
    facts: [
      { stat: 'More than 80% of AI projects fail, roughly twice the failure rate of technology projects that do not involve AI.', source: 'RAND, 2025' },
      { stat: '85% of AI project failures trace to data quality and integration, not model capability.', source: 'Gartner, 2025' },
      { stat: '42% of companies abandoned most of their AI initiatives in 2025, up from 17% a year earlier.', source: 'S&P Global Market Intelligence, 2025' },
      { stat: 'Workflow redesign is the single biggest driver of AI profit impact; only 21% of companies have redesigned even one workflow.', source: 'McKinsey, The State of AI, 2025' },
    ],
  },
];
