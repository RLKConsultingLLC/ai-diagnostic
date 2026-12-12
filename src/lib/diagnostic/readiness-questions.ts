// =============================================================================
// RLK AI Diagnostic. Readiness Track Question Bank
// =============================================================================
// For organizations that have not started with AI, or are only informally
// exploring. Measures the same five dimensions as the performance track, but
// every question is answerable by a leader with zero AI activity, because it
// measures the organizational traits that predict AI success before any AI
// exists: how the company adopts anything new, who can say yes, whether it
// knows its own workflows, how fast it decides, and whether it knows its
// numbers.
//
// Scoring uses the same 0/1/2/3/5 ladder as the performance track. Every
// question also receives an "I don't know" option at serve time (see
// question-router.ts). Choosing it is not penalized as a zero; it is excluded
// from scoring and counted as a visibility gap, which is itself a finding.
// =============================================================================

import type { AIMaturity, AssessmentTrack, DiagnosticQuestion } from '@/types/diagnostic';

// Re-export for convenience so consumers can import everything from one place.
export type { AIMaturity, AssessmentTrack };

// ---------------------------------------------------------------------------
// The sorting question. Asked before everything else. Not scored.
// Routes the respondent to the readiness or performance track.
// ---------------------------------------------------------------------------

export interface MaturityOption {
  value: AIMaturity;
  label: string;
  description: string;
}

export const MATURITY_QUESTION: {
  text: string;
  subtext: string;
  options: MaturityOption[];
} = {
  text: 'Where is your organization with AI today?',
  subtext:
    'There is no wrong answer. Most organizations are earlier than the headlines suggest, and the diagnostic adapts to wherever you are.',
  options: [
    {
      value: 'not_started',
      label: 'Nothing organized yet',
      description:
        'Individuals may be curious, but the company has no official AI activity.',
    },
    {
      value: 'exploring',
      label: 'Informal exploration',
      description:
        'A few people experiment with tools on their own. Nothing sanctioned or funded.',
    },
    {
      value: 'piloting',
      label: 'Active pilots',
      description:
        'One or more sanctioned AI projects are underway, but little or nothing is in production.',
    },
    {
      value: 'in_production',
      label: 'In production',
      description: 'AI is live inside at least one real workflow.',
    },
    {
      value: 'scaled',
      label: 'Scaled and owned',
      description:
        'AI runs across multiple functions with executive ownership and a budget.',
    },
  ],
};

export function trackForMaturity(maturity: AIMaturity): AssessmentTrack {
  return maturity === 'not_started' || maturity === 'exploring'
    ? 'readiness'
    : 'performance';
}

// ---------------------------------------------------------------------------
// Readiness question bank. 22 questions, 5 dimensions.
// ---------------------------------------------------------------------------

export const READINESS_QUESTIONS: DiagnosticQuestion[] = [
  // ==========================================================================
  // ADOPTION BEHAVIOR. How your organization takes to anything new.
  // ==========================================================================
  {
    id: 'R-AB-01',
    dimension: 'adoption_behavior',
    text: 'Think about the last new software your company rolled out to everyone. What actually happened?',
    subtext: 'Any system counts: a CRM, an expense tool, a chat platform.',
    options: [
      { text: 'It quietly died. People went back to the old way within a month.', score: 0 },
      { text: 'A few enthusiasts still use it. Most never really started.', score: 1 },
      { text: 'About half adopted it, with workarounds and grumbling.', score: 2 },
      { text: 'Most people adopted it, helped by real training and follow-through.', score: 3 },
      { text: 'It stuck fast, and people found uses for it we never planned.', score: 5 },
    ],
    weight: 1.3,
    tags: ['adoption', 'change'],
  },
  {
    id: 'R-AB-02',
    dimension: 'adoption_behavior',
    text: 'Is anyone at your company already using AI tools on their own, without being asked to?',
    options: [
      { text: 'No sign of it anywhere.', score: 0 },
      { text: 'Probably, but it is invisible or quietly discouraged.', score: 1 },
      { text: 'Yes, a few people. Nobody has given them guidance either way.', score: 2 },
      { text: 'Yes, and we have started paying attention to what they are learning.', score: 3 },
      { text: 'Yes, and we actively find them and spread what works.', score: 5 },
    ],
    weight: 1.2,
    tags: ['adoption', 'experimentation'],
  },
  {
    id: 'R-AB-03',
    dimension: 'adoption_behavior',
    text: 'How does your leadership team personally relate to AI right now?',
    options: [
      { text: 'It does not come up.', score: 0 },
      { text: 'Curiosity in conversation, nothing in practice.', score: 1 },
      { text: 'One or two executives experiment on their own.', score: 2 },
      { text: 'Most of the leadership team has tried the tools on real work.', score: 3 },
      { text: 'Leaders use AI weekly and talk openly about what they learn.', score: 5 },
    ],
    weight: 1.3,
    tags: ['adoption', 'leadership'],
  },
  {
    id: 'R-AB-04',
    dimension: 'adoption_behavior',
    text: 'When someone proposes changing how work gets done, what is the typical reception?',
    options: [
      { text: 'Change proposals die in the suggestion stage.', score: 0 },
      { text: 'Heard politely, rarely acted on.', score: 1 },
      { text: 'Acted on when a crisis forces the issue.', score: 2 },
      { text: 'Taken seriously, with a real path to evaluation.', score: 3 },
      { text: 'Actively hunted. We reward people who retire old processes.', score: 5 },
    ],
    weight: 1.1,
    tags: ['adoption', 'change'],
  },
  {
    id: 'R-AB-05',
    dimension: 'adoption_behavior',
    text: 'When a shift arrives that demands new skills, how does your company respond?',
    subtext: 'A new system, a new regulation, a new market. Any of them.',
    options: [
      { text: 'We hire our way out of it or muddle through.', score: 0 },
      { text: 'Someone circulates a link to a training video.', score: 1 },
      { text: 'One-off workshops happen when somebody pushes for them.', score: 2 },
      { text: 'Structured training, with time carved out to actually practice.', score: 3 },
      { text: 'Learning is continuous and tied to how the work itself changes.', score: 5 },
    ],
    weight: 1.0,
    tags: ['adoption', 'skills'],
  },

  // ==========================================================================
  // AUTHORITY STRUCTURE. Who can say yes, and how fast.
  // ==========================================================================
  {
    id: 'R-AS-01',
    dimension: 'authority_structure',
    text: 'If a team wanted to try a $500-a-month software tool next week, what would it take?',
    options: [
      { text: 'Nobody knows. It would stall on the question of who decides.', score: 0 },
      { text: 'Multiple approvals reaching the executive level.', score: 1 },
      { text: 'A formal request, with a wait measured in months.', score: 2 },
      { text: 'A manager sign-off and a security check. Days, not months.', score: 3 },
      { text: 'Clear guardrails let teams start small immediately.', score: 5 },
    ],
    weight: 1.5,
    tags: ['authority', 'approvals'],
  },
  {
    id: 'R-AS-02',
    dimension: 'authority_structure',
    text: 'If your company decided tomorrow to take AI seriously, who would own it?',
    options: [
      { text: 'Genuinely no one. It would become a committee or an argument.', score: 0 },
      { text: 'IT by default, without a mandate or a budget.', score: 1 },
      { text: 'An enthusiastic volunteer, on top of their day job.', score: 2 },
      { text: 'A named leader with budget, though accountability would be shared.', score: 3 },
      { text: 'Obvious: a leader with budget, authority, and a number to hit.', score: 5 },
    ],
    weight: 1.5,
    tags: ['authority', 'ownership'],
  },
  {
    id: 'R-AS-03',
    dimension: 'authority_structure',
    text: 'Mid-year, a clearly better use for $100K appears. Can the money actually move?',
    options: [
      { text: 'Budgets are locked. It waits for next year.', score: 0 },
      { text: 'Only with executive escalation and visible pain.', score: 1 },
      { text: 'Possible, but slow enough that momentum usually dies first.', score: 2 },
      { text: 'A defined process exists and works within weeks.', score: 3 },
      { text: 'Reallocation is routine. Budgets follow evidence here.', score: 5 },
    ],
    weight: 1.2,
    tags: ['authority', 'budget'],
  },
  {
    id: 'R-AS-04',
    dimension: 'authority_structure',
    text: 'What is the default posture of legal and compliance when something new shows up?',
    options: [
      { text: 'Everything is no until proven otherwise, with no path to yes.', score: 0 },
      { text: 'Slow reviews against criteria nobody can name.', score: 1 },
      { text: 'Cooperative but overloaded. A bottleneck by capacity, not intent.', score: 2 },
      { text: 'Clear criteria and predictable timelines.', score: 3 },
      { text: 'In the room early, shaping what is possible instead of blocking it.', score: 5 },
    ],
    weight: 1.1,
    tags: ['authority', 'compliance'],
  },
  {
    id: 'R-AS-05',
    dimension: 'authority_structure',
    text: 'Who can see and use your company\'s data?',
    options: [
      { text: 'Data lives in personal spreadsheets and inboxes.', score: 0 },
      { text: 'Each system is an island with its own gatekeeper.', score: 1 },
      { text: 'Central reports exist. Raw access takes a ticket and a wait.', score: 2 },
      { text: 'Most teams can self-serve the data they need.', score: 3 },
      { text: 'Governed, documented, and accessible by design.', score: 5 },
    ],
    weight: 1.2,
    tags: ['authority', 'data'],
  },

  // ==========================================================================
  // WORKFLOW INTEGRATION. Whether you know your own work.
  // ==========================================================================
  {
    id: 'R-WI-01',
    dimension: 'workflow_integration',
    text: 'Pick your three most expensive workflows. How well are they actually documented?',
    subtext: 'The processes where the most payroll goes every month.',
    options: [
      { text: 'They live in people\'s heads.', score: 0 },
      { text: 'Outdated documents nobody trusts.', score: 1 },
      { text: 'Partially mapped, in pockets.', score: 2 },
      { text: 'Documented and mostly current.', score: 3 },
      { text: 'Mapped with cost, time, and an owner attached to each.', score: 5 },
    ],
    weight: 1.4,
    tags: ['workflow', 'documentation'],
  },
  {
    id: 'R-WI-02',
    dimension: 'workflow_integration',
    text: 'How many separate systems does a single customer order, case, or claim touch on its way through?',
    options: [
      { text: 'Nobody could answer this question.', score: 0 },
      { text: 'Many, with manual re-keying between them.', score: 1 },
      { text: 'We know the number. The handoffs are painful.', score: 2 },
      { text: 'Integrated for the main path, rough at the edges.', score: 3 },
      { text: 'One connected flow we can see end to end.', score: 5 },
    ],
    weight: 1.2,
    tags: ['workflow', 'systems'],
  },
  {
    id: 'R-WI-03',
    dimension: 'workflow_integration',
    text: 'Where does your team\'s time actually go in a typical week?',
    options: [
      { text: 'Nobody measures this anywhere.', score: 0 },
      { text: 'Gut feel only.', score: 1 },
      { text: 'Measured in a few departments, ignored elsewhere.', score: 2 },
      { text: 'Credible estimates exist for the major roles.', score: 3 },
      { text: 'We know cost per workflow and we track it.', score: 5 },
    ],
    weight: 1.2,
    tags: ['workflow', 'time'],
  },
  {
    id: 'R-WI-04',
    dimension: 'workflow_integration',
    text: 'When a process changes, how do the people who do the work find out?',
    options: [
      { text: 'They discover it when something breaks.', score: 0 },
      { text: 'An email nobody reads.', score: 1 },
      { text: 'Managers cascade it, unevenly.', score: 2 },
      { text: 'A change process with training and a feedback loop.', score: 3 },
      { text: 'Change is versioned, communicated, and owned like a product.', score: 5 },
    ],
    weight: 1.0,
    tags: ['workflow', 'change'],
  },

  // ==========================================================================
  // DECISION VELOCITY. How fast anything moves here.
  // ==========================================================================
  {
    id: 'R-DV-01',
    dimension: 'decision_velocity',
    text: 'From "good idea" to "someone is actually working on it": how long, typically?',
    options: [
      { text: 'Ideas have no path here. They wait for a reorg.', score: 0 },
      { text: 'Quarters.', score: 1 },
      { text: 'Months.', score: 2 },
      { text: 'Weeks.', score: 3 },
      { text: 'Days for small bets. We start small on purpose.', score: 5 },
    ],
    weight: 1.5,
    tags: ['velocity', 'ideas'],
  },
  {
    id: 'R-DV-02',
    dimension: 'decision_velocity',
    text: 'What happens to projects that are not working?',
    options: [
      { text: 'They run forever. Killing something is a career risk.', score: 0 },
      { text: 'They fade out without anyone deciding anything.', score: 1 },
      { text: 'Killed eventually, long after everyone knew.', score: 2 },
      { text: 'Reviewed against criteria. Most get a real decision.', score: 3 },
      { text: 'Kill dates are set at launch, and stopping is respected.', score: 5 },
    ],
    weight: 1.3,
    tags: ['velocity', 'discipline'],
  },
  {
    id: 'R-DV-03',
    dimension: 'decision_velocity',
    text: 'How long does it take your company to buy software?',
    options: [
      { text: 'We avoid buying software because of what the process does to us.', score: 0 },
      { text: 'Six months or more.', score: 1 },
      { text: 'About a quarter.', score: 2 },
      { text: 'A few weeks, with clear steps.', score: 3 },
      { text: 'Days under a defined threshold. Procurement enables.', score: 5 },
    ],
    weight: 1.1,
    tags: ['velocity', 'procurement'],
  },
  {
    id: 'R-DV-04',
    dimension: 'decision_velocity',
    text: 'A competitor announces something that changes your market. What happens here in the first 30 days?',
    options: [
      { text: 'Nothing visible.', score: 0 },
      { text: 'Leadership discusses it. No action follows.', score: 1 },
      { text: 'A task force forms and reports back eventually.', score: 2 },
      { text: 'Priorities shift within the quarter.', score: 3 },
      { text: 'A named owner and a response plan inside the month.', score: 5 },
    ],
    weight: 1.1,
    tags: ['velocity', 'competitive'],
  },

  // ==========================================================================
  // ECONOMIC TRANSLATION. Whether you know your numbers.
  // ==========================================================================
  {
    id: 'R-ET-01',
    dimension: 'economic_translation',
    text: 'Could you name, within 20 percent, what your most expensive workflow costs per year?',
    options: [
      { text: 'No, and we could not produce the number.', score: 0 },
      { text: 'Finance could build it, given a few weeks.', score: 1 },
      { text: 'We know it for one or two workflows.', score: 2 },
      { text: 'Yes for the major ones, refreshed occasionally.', score: 3 },
      { text: 'Yes. Cost per workflow is a managed number here.', score: 5 },
    ],
    weight: 1.5,
    tags: ['economics', 'baseline'],
  },
  {
    id: 'R-ET-02',
    dimension: 'economic_translation',
    text: 'After your company invests in technology, how do you know whether it worked?',
    options: [
      { text: 'We do not look back.', score: 0 },
      { text: 'Anecdotes.', score: 1 },
      { text: 'Usage numbers, but not dollar numbers.', score: 2 },
      { text: 'Before-and-after numbers for the major investments.', score: 3 },
      { text: 'A named metric, a baseline, and an owner for every material investment.', score: 5 },
    ],
    weight: 1.4,
    tags: ['economics', 'measurement'],
  },
  {
    id: 'R-ET-03',
    dimension: 'economic_translation',
    text: 'If a tool freed up 10 percent of a team\'s week, what would your company do with the recovered time?',
    options: [
      { text: 'Nothing. It would dissolve invisibly into the week.', score: 0 },
      { text: 'It would depend entirely on the manager.', score: 1 },
      { text: 'We would notice it but not redeploy it.', score: 2 },
      { text: 'We would deliberately redeploy it against the backlog.', score: 3 },
      { text: 'The reallocation would be planned before the tool ever shipped.', score: 5 },
    ],
    weight: 1.3,
    tags: ['economics', 'capacity'],
  },
  {
    id: 'R-ET-04',
    dimension: 'economic_translation',
    text: 'How involved is your CFO or finance lead in technology decisions?',
    options: [
      { text: 'Finance sees invoices, not decisions.', score: 0 },
      { text: 'Consulted at approval, after the design is already fixed.', score: 1 },
      { text: 'Involved on big-ticket items only.', score: 2 },
      { text: 'In the room early for major initiatives.', score: 3 },
      { text: 'Finance co-owns the business case and its baseline.', score: 5 },
    ],
    weight: 1.2,
    tags: ['economics', 'finance'],
  },
];

// ---------------------------------------------------------------------------
// Performance track survivors. The sharpest 22 of the original 61, chosen to
// eliminate redundancy and enterprise-only framing. IDs are unchanged so the
// permanent session dataset stays comparable.
// ---------------------------------------------------------------------------

export const PERFORMANCE_TRACK_IDS: string[] = [
  // Adoption behavior
  'AB-01', 'AB-02', 'AB-05', 'AB-12',
  // Authority structure
  'AS-01', 'AS-02', 'AS-03', 'AS-05', 'AS-10',
  // Workflow integration
  'WI-01', 'WI-02', 'WI-03', 'WI-05',
  // Decision velocity
  'DV-01', 'DV-02', 'DV-05', 'DV-09', 'DV-11',
  // Economic translation
  'ET-01', 'ET-02', 'ET-04', 'ET-12',
];
