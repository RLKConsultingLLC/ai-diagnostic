// =============================================================================
// RLK AI Diagnostic. Organizational Archetypes
// =============================================================================
// A stage number is forgettable. A named pattern gets repeated in hallways
// and board rooms. The archetype is computed from the SHAPE of the five
// dimension scores relative to each other, so two companies with the same
// overall score can land in very different archetypes.
//
// Rules of the naming: plain words, no jargon, each name something a leader
// could say out loud about their own company without wincing. Every
// description states the pattern, the risk, and the advantage in it.
// =============================================================================

import type {
  Archetype,
  Dimension,
  DimensionScore,
  VisibilityGap,
} from '@/types/diagnostic';

// How far above/below the respondent's own mean a dimension must sit to
// count as a genuine high or low. Keeps archetypes about shape, not level.
const SPREAD_THRESHOLD = 12;

function scoreOf(scores: DimensionScore[], dim: Dimension): number {
  return scores.find((s) => s.dimension === dim)?.normalizedScore ?? 0;
}

export function computeArchetype(
  dimensionScores: DimensionScore[],
  visibilityGap?: VisibilityGap
): Archetype {
  const scored = dimensionScores.filter((d) => d.questionCount > 0);

  // Heavy visibility gap overrides shape: the defining trait is that the
  // organization cannot see itself.
  if ((visibilityGap?.total ?? 0) >= 6 || scored.length <= 3) {
    return {
      key: 'flying_instrumentless',
      name: 'Flying Without Instruments',
      line: 'The defining pattern is how much of its own operation leadership cannot currently see.',
      description:
        'Many of these questions came back "I don\'t know," and that is the finding. Decisions here run on instinct because the gauges were never installed. The good news: instrumentation is a faster fix than culture, and companies that measure first capture value first.',
    };
  }

  const mean =
    scored.reduce((s, d) => s + d.normalizedScore, 0) / Math.max(scored.length, 1);

  const ab = scoreOf(dimensionScores, 'adoption_behavior');
  const as_ = scoreOf(dimensionScores, 'authority_structure');
  const wi = scoreOf(dimensionScores, 'workflow_integration');
  const dv = scoreOf(dimensionScores, 'decision_velocity');
  const et = scoreOf(dimensionScores, 'economic_translation');

  const hi = (v: number) => v - mean >= SPREAD_THRESHOLD;
  const lo = (v: number) => mean - v >= SPREAD_THRESHOLD;

  // Ordered pattern matching: most specific first.
  if ((hi(ab) || hi(dv)) && lo(et)) {
    return {
      key: 'fast_blind',
      name: 'Fast Movers Who Cannot See the Money',
      line: 'Plenty of motion, no financial instrumentation to prove any of it.',
      description:
        'People here adopt willingly and decisions move, which most companies would envy. The gap is a finance layer that never learned to measure the work: no baselines, no cost per workflow, no way to show the board what the motion earned. Until the measurement catches up, every AI win will be real and invisible at the same time.',
    };
  }

  if (hi(et) && (lo(ab) || lo(wi))) {
    return {
      key: 'measured_still',
      name: 'Accountants of a Standing Army',
      line: 'The measurement discipline is real. The adoption it should be measuring has not shown up.',
      description:
        'Finance knows its numbers, which puts this company ahead of most. What is missing is the behavior worth measuring: adoption is thin and the workflows have not changed shape. The machinery for proving value exists. Point it at actual experiments and this pattern converts faster than almost any other.',
    };
  }

  if (lo(as_) && (hi(ab) || hi(wi))) {
    return {
      key: 'bottom_up',
      name: 'A Grassroots Company With a Locked Front Office',
      line: 'The workforce is already moving. Authority has not caught up.',
      description:
        'Adoption is happening from below, quietly and sometimes without permission. The constraint is structural: unclear ownership, slow approvals, and nobody with a budget and a number. The energy is the hard part, and this company already has it. Give it a decision path and the pattern rerates quickly.',
    };
  }

  if (hi(as_) && lo(dv)) {
    return {
      key: 'governed_stalled',
      name: 'Perfectly Governed, Going Nowhere',
      line: 'The structures exist. The speed does not.',
      description:
        'Ownership is clear and governance is real, which is more than most can say. The trouble is pace: ideas wait, procurement crawls, and underperformers linger. Governance built for control now needs a throttle position for speed. The fix is process, and process is fixable by decision.',
    };
  }

  if (lo(wi) && hi(ab)) {
    return {
      key: 'enthusiast_islands',
      name: 'A Thousand Islands of Enthusiasm',
      line: 'Individuals have adopted. The workflows have not.',
      description:
        'People use the tools and like them, but the work itself still runs the old way: AI sits beside the process instead of inside it. This is the most common shape in the market and the reason most pilots die. Workflow redesign is the single biggest driver of profit impact, and it is the exact next move here.',
    };
  }

  const spread = Math.max(...scored.map((d) => d.normalizedScore)) -
    Math.min(...scored.map((d) => d.normalizedScore));

  if (spread < SPREAD_THRESHOLD) {
    if (mean >= 65) {
      return {
        key: 'balanced_ahead',
        name: 'The Rare Balanced Operator',
        line: 'No weak flank. The job now is compounding, and staying paranoid.',
        description:
          'All five dimensions move together at a level most companies do not reach. Fewer than 13% of companies are genuinely ready to capture AI value, and this pattern is what ready looks like. The risk changes shape at this altitude: complacency, not capability. Keep the kill dates and keep measuring.',
      };
    }
    if (mean >= 40) {
      return {
        key: 'balanced_middle',
        name: 'Solidly, Dangerously Average',
        line: 'Nothing is broken. Nothing is compounding either.',
        description:
          'Every dimension sits in the middle: adoption without conviction, governance without teeth, measurement without consequences. Average is the most dangerous place in this market because it feels safe while the gap to the leaders widens. Pick one dimension and break the tie on purpose.',
      };
    }
    return {
      key: 'blank_slate',
      name: 'The Unwritten Company',
      line: 'Early everywhere, committed nowhere, and unburdened by bad habits.',
      description:
        'Nothing here is built yet, which is a cleaner starting position than inheriting a tangle of stalled pilots and shelfware contracts. Companies in this shape can skip the expensive mistakes entirely: name an owner, pick one workflow, measure it before touching it. Starting late with discipline beats starting early with none.',
    };
  }

  // Mixed spread with no dominant signature: name the strongest and weakest.
  const strongest = [...scored].sort((a, b) => b.normalizedScore - a.normalizedScore)[0];
  const weakest = [...scored].sort((a, b) => a.normalizedScore - b.normalizedScore)[0];
  const label = (d: Dimension) =>
    d.split('_').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

  return {
    key: 'uneven_builder',
    name: 'Strong Spine, Missing Limb',
    line: `${label(strongest.dimension)} carries this company. ${label(weakest.dimension)} is the drag.`,
    description:
      `One capability is genuinely developed while another lags far behind, and the gap between them sets the ceiling: the organization can only move as fast as its weakest dimension allows. The plan in this report starts with ${label(weakest.dimension).toLowerCase()} for exactly that reason.`,
  };
}
