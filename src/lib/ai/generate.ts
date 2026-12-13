// =============================================================================
// RLK AI Diagnostic. Report Generation via Claude API
// =============================================================================

import Anthropic from '@anthropic-ai/sdk';
import { FAST_CALL, NARRATIVE_CALL, maxTokens } from '@/lib/ai/model';
import { v4 as uuidv4 } from 'uuid';
import type {
  DiagnosticResult,
  GeneratedReport,
  ReportSection,
  CompetitorPosition,
} from '@/types/diagnostic';
import type { CompanyResearchProfile } from '@/types/research';
import {
  SECTION_PROMPTS,
  SECTION_ORDER,
  sectionTitlesForTrack,
  trackOf,
} from '@/lib/ai/prompts';
import { deduplicateReport } from '@/lib/ai/postProcess';
import { stripEmDash, scrubSemicolons, NO_EM_DASH_DIRECTIVE } from '@/lib/text/strip-em-dash';

// ---------------------------------------------------------------------------
// Client singleton
// ---------------------------------------------------------------------------

let _client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!_client) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error(
        'ANTHROPIC_API_KEY is not set. Add it to your environment variables.'
      );
    }
    _client = new Anthropic({ apiKey });
  }
  return _client;
}

const MAX_TOKENS = 2048;

// ---------------------------------------------------------------------------
// Generate a single report section
// ---------------------------------------------------------------------------

// Phrases that must never appear in a report. If a generated section slips,
// it is regenerated (up to twice) with a pointed correction naming what it
// did wrong, then we ship the best we have (the deterministic scrubbers
// still run regardless). "leverage" is banned except as the hyphenated
// adjective ("highest-leverage"), which our own data block uses.
const BANNED_PHRASE_RE =
  /\bnot just\b|\bhonest(?:ly)?\b|\bjourney\b|\bdelve\b|\brobust\b|\bseamless(?:ly)?\b|\bholistic\b|\becosystems?\b|\bsynerg\w*\b|\bbest-in-class\b|\bunpack\b|\bdeep dive\b|(?<!-)\bleverag(?:e|ing|ed)\b|\bin short\b|\bin summary\b|\bin conclusion\b|\bat the end of the day\b|\blandscapes?\b|\btestament\b|\bcornerstone\b|\btapestry\b|\bbeacon\b|\bcrucial(?:ly)?\b|\bvital(?:ly)?\b|\bpivotal\b|\bboasts?\b|\bunderscore(?:s|d)?\b|\bgame-chang\w*\b|\brevolutioniz\w*\b|\bparadigm\b|\bworth noting\b|\bimportant to note\b|\bkeep in mind\b|\bnotably\b|\bimportantly\b|\binterestingly\b|\bhere's the thing\b|\bmoreover\b|\bfurthermore\b|\badditionally\b|\bas we've seen\b|\bas mentioned earlier\b|\bin today's\b|\bin an era\b|\bserves as\b|\bstands as\b|\bplays a \w+ role\b|\bnavigat(?:e|ing|es)\b(?!\s+(?:to|back|away)\b)|\bquiet part\b|\blet that sink in\b|\bsit with that\b|\bread that twice\b|\bquietly (?:build|dominat|transform|reshap|becom|revolution)\w*\b|\bstark reminder\b|\bcannot be overstated\b|\btreasure trove\b|\bwatershed moment\b|\bdouble-edged sword\b|\bpaving the way\b|\busher(?:s|ing)? in\b|\bever-evolving\b|\bfast-paced world\b|\bdigital age\b|\bactionable insights?\b|\bmyriad\b|\bplethora\b|\bmultifaceted\b|\brealms?\b|\bsymphony\b|\binterplay\b|\bintricac\w+\b|\bmeticulous\w*\b|\bgroundbreaking\b|\btransformative\b|\bcutting-edge\b|\bstate-of-the-art\b|\bunwavering\b|\bfoster(?:s|ing|ed)?\s+(?:an?|the|collaboration|innovation|growth|trust|culture|relationships?|engagement|communication|environment|sense|creativity|loyalty)\b|\bgarner\w*\b|\bshowcas\w+\b|\bspearhead\w*\b|\bbolster\w*\b|\bstreamlin\w+\b|\bempower\w*\b|\bharness(?:es|ing|ed)?\b|\bunleash\w*\b|\bembark\w*\b|\butiliz\w+\b|\bonly time will tell\b|\bremains to be seen\b|\bone thing is clear\b|\bwhile challenges remain\b|\byou're not alone\b|\bexperts (?:argue|say|note|agree|suggest)\b|\bindustry reports\b|\bobservers (?:have |)not\w*\b|\bpicture this\b|\bimagine a world\b|\bat its core\b|\bnestled\b|\bin the heart of\b|\ba whopping\b|\bhere's the kicker\b|\breceipts\b(?!\s+(?:to|for|from|in|on|attached|folder)\b)|\b(?:programme|colour|colours|labour|favour|favours|honour|honours|behaviour|behaviours|centre|centres|licence|licences|defence|defences|offence|offences|judgement|judgements|whilst|amongst|grey|cheque|maths|organis\w+|realis\w+|recognis\w+|summaris\w+|standardis\w+|amortis\w+|prioritis\w+|optimis\w+|customis\w+|apologis\w+|analyse|analysed|analysing|practise|practised|cancelled|travelled|modelling|labelling|fulfil|instalment|enrolment|skilful)\b|\bmore than ever before\b|\bwhich is to say\b|\bthat is to say\b|\bput differently\b|\bwhat no one(?: else)? is talking about\b|\bwhat nobody(?:'s| is) (?:talking about|saying)\b|\bcircling back\b|\bas we've established\b|,\s(?:highlighting|underscoring|emphasizing|showcasing|cementing|solidifying|signaling)\b|\bthe whole (?:ask|game|point|ballgame)\b|,\s*which (?:is (?:the whole|exactly why|what)\b|raises\b)|\b(?:and|but) the \w+ just changed\b|\barithmetic\b|\bdearest\b|\bper cent\b|\bfortnight\b|\blearnt\b|\bspelt\b|\bread (?:the|that|this)(?: (?!(?:and|then|or|but)\b)[\w-]+){0,5} again\b|\blook at(?: (?!(?:and|then|or|but)\b)[\w-]+){0,6} again\b|\bnow look at\b|\bbefore you finish your coffee\b|\bback of an? envelope\b|\bthe uncomfortable (?:one|part|truth|bit)\b|\bthe part that surprises\b|\bnobody (?:uses|tells you|talks about)\b|\bhas not tried\b|\bhappens to be true\b|\b(?:stated|printed|out)\b[^.]{0,12}\bin the open\b|\bthe entire opportunity\b|\bnot a scandal\b|\bnot generosity\b|\bnothing is hidden\b|\band you are on one of them\b|\bwould rather be having\b|\b(?:to|worth) sit(?:ting)? with(?=$|[.,;:!?)]|\s+(?:that|this|it|those|these|for a|the (?:numbers?|figures?|facts?|idea|gap|results?|math|data|findings?|answer|question))\b)|\b\d+ days from now\b|\bbuilt for (?:that|this) world\b|\bwill never be the same\b|\byour move\b|\bthe move is yours\b|\bwithout (?:sacrificing|compromising)\b|\bsingle most\b|\barguably the most\b|\blooking ahead\b|\b(?:adds? )?another layer\b|\bjust as important\b|\bif you (?:take|remember) one thing\b|\ba \w+ (?:gap|problem|issue|failure|question), not a \w+ (?:gap|problem|issue|failure|question)\b/i;

// Consecutive sentences opening with the same word read as machine rhythm.
// Conservative detector: prose sentences only, articles excluded, both
// sentences must be substantial. Returns the repeated word or null.
function findAnaphora(text: string): string | null {
  const body = text
    .split('\n')
    .filter((l) => !/^\s*(#|[-*]\s|\d+\.\s|\|)/.test(l))
    .join(' ');
  const sentences = body
    .split(/(?<=[.!?])\s+/)
    .map((x) => x.trim())
    .filter((x) => x.split(/\s+/).length > 3);
  const SKIP = new Set(['the', 'a', 'an', 'this', 'it']);
  for (let i = 1; i < sentences.length; i++) {
    const w1 = sentences[i - 1].split(/\s+/)[0]?.replace(/[^A-Za-z']/g, '').toLowerCase();
    const w2 = sentences[i].split(/\s+/)[0]?.replace(/[^A-Za-z']/g, '').toLowerCase();
    if (w1 && w1.length > 1 && w1 === w2 && !SKIP.has(w1)) return w1;
  }
  return null;
}

const MAX_STYLE_RETRIES = 2;

export async function generateReportSection(
  sectionSlug: string,
  result: DiagnosticResult,
  research?: CompanyResearchProfile,
  priorContext?: string,
  attempt = 0,
  lastViolation?: string
): Promise<string> {
  const promptFn = SECTION_PROMPTS[sectionSlug];
  if (!promptFn) {
    throw new Error(
      `Unknown section slug: "${sectionSlug}". Valid slugs: ${Object.keys(SECTION_PROMPTS).join(', ')}`
    );
  }

  const { system, user } = promptFn(result, research);
  const retryNote = lastViolation
    ? `\n\nYOUR PREVIOUS DRAFT WAS REJECTED: ${lastViolation}. Rewrite the section in full and follow every style rule exactly. Plain words, direct statements, no corporate vocabulary.`
    : '';
  const fullUser = (priorContext
    ? `PRIOR SECTIONS CONTEXT (reference these findings where relevant, do not repeat them verbatim):\n${priorContext}\n\n---\n\n${user}`
    : user) + retryNote;
  const client = getClient();

  // Always inject the anti-em-dash directive into every system prompt.
  // This is one of two defenses. The other is the runtime stripper below.
  const guardedSystem = `${system}\n\n${NO_EM_DASH_DIRECTIVE}`;

  const response = await client.messages.create({
    ...NARRATIVE_CALL,
    max_tokens: maxTokens(MAX_TOKENS),
    system: guardedSystem,
    messages: [{ role: 'user', content: fullUser }],
  });

  // Extract text from the response content blocks
  const text = response.content
    .filter((block): block is Anthropic.TextBlock => block.type === 'text')
    .map((block) => block.text)
    .join('\n\n');

  if (!text) {
    throw new Error(
      `Empty response from Claude for section "${sectionSlug}". Stop reason: ${response.stop_reason}`
    );
  }

  // Style backstop: banned phrases and anaphora each trigger a full
  // regeneration with a correction naming the violation, up to twice.
  if (attempt < MAX_STYLE_RETRIES) {
    const found = text.match(BANNED_PHRASE_RE);
    const repeated = found ? null : findAnaphora(text);
    if (found || repeated) {
      const violation = found
        ? `it contained the banned wording "${found[0]}"`
        : `two consecutive sentences both begin with "${repeated}"`;
      console.warn(`[Report] Section "${sectionSlug}" rejected (attempt ${attempt + 1}): ${violation}`);
      return generateReportSection(sectionSlug, result, research, priorContext, attempt + 1, violation);
    }
  }

  // Converging final pass: if violations survive full regeneration, a
  // surgical edit rewrites only the offending words. Unlike regeneration,
  // this cannot introduce new content, so it converges.
  const polished = await patchStyleViolations(text, sectionSlug);

  // Final defense: deterministic scrubbers, no matter what the model did.
  return scrubSemicolons(stripEmDash(polished));
}

// Surgical style patcher. Reproduces the text verbatim except for the
// minimal edits needed to clear the named violations. Two passes max.
async function patchStyleViolations(text: string, sectionSlug: string): Promise<string> {
  let current = text;
  for (let pass = 0; pass < 2; pass++) {
    const found = current.match(BANNED_PHRASE_RE);
    const repeated = found ? null : findAnaphora(current);
    if (!found && !repeated) return current;

    const violation = found
      ? `the banned wording "${found[0]}"`
      : `two consecutive sentences beginning with the same word ("${repeated}")`;
    console.warn(`[Report] Section "${sectionSlug}" patch pass ${pass + 1}: ${violation}`);

    const client = getClient();
    const response = await client.messages.create({
      ...FAST_CALL,
      max_tokens: maxTokens(MAX_TOKENS),
      system: `You are a surgical line editor. Reproduce the text EXACTLY as given, changing only the minimal words required to fix the named problem. Keep every fact, number, heading, and markdown structure identical. Return only the corrected text.\n\n${NO_EM_DASH_DIRECTIVE}`,
      messages: [{
        role: 'user',
        content: `Fix exactly one problem in this text: it contains ${violation}. Rewrite the smallest possible number of words to remove it. Change nothing else.\n\n${current}`,
      }],
    });
    const patched = response.content
      .filter((block): block is Anthropic.TextBlock => block.type === 'text')
      .map((block) => block.text)
      .join('\n\n');
    if (patched) current = patched;
  }
  return current;
}

// ---------------------------------------------------------------------------
// Single-wave parallel generation (fits within Vercel 60s function limit)
// ---------------------------------------------------------------------------

export async function generateFullReport(
  result: DiagnosticResult,
  research?: CompanyResearchProfile
): Promise<GeneratedReport> {
  // Generate all sections in parallel. single wave for speed
  const titles = sectionTitlesForTrack(trackOf(result));
  const allPromises: Promise<ReportSection>[] = SECTION_ORDER.map(
    async (slug) => {
      const content = await generateReportSection(slug, result, research);
      return { title: titles[slug], slug, content };
    }
  );

  // Generate competitor positions in parallel using research intelligence
  const competitorPromise = generateCompetitorPositions(result, research);

  const [sections, competitorPositions] = await Promise.all([
    Promise.all(allPromises),
    competitorPromise,
  ]);

  return {
    id: uuidv4(),
    diagnosticResultId: result.id,
    generatedAt: new Date().toISOString(),
    sections,
    companyProfile: result.companyProfile,
    stageClassification: result.stageClassification,
    economicEstimate: result.economicEstimate,
    competitorPositions,
  };
}

// ---------------------------------------------------------------------------
// Competitor position estimation via Claude + research data
// ---------------------------------------------------------------------------

async function generateCompetitorPositions(
  result: DiagnosticResult,
  research?: CompanyResearchProfile,
): Promise<CompetitorPosition[]> {
  try {
    const client = getClient();
    const industry = result.companyProfile.industry;
    const capScore = (
      (result.dimensionScores.find(d => d.dimension === 'adoption_behavior')?.normalizedScore || 0) * 0.5 +
      (result.dimensionScores.find(d => d.dimension === 'workflow_integration')?.normalizedScore || 0) * 0.5
    );
    const readyScore = (
      (result.dimensionScores.find(d => d.dimension === 'authority_structure')?.normalizedScore || 0) * 0.4 +
      (result.dimensionScores.find(d => d.dimension === 'decision_velocity')?.normalizedScore || 0) * 0.3 +
      (result.dimensionScores.find(d => d.dimension === 'economic_translation')?.normalizedScore || 0) * 0.3
    );

    // Build research context for Claude
    let researchContext = '';
    if (research?.competitorAIActivity?.length) {
      researchContext += '\nCOMPETITOR AI ACTIVITY (from public research):\n';
      research.competitorAIActivity.forEach((c) => {
        researchContext += `- ${c.competitorName}: ${c.activity} (${c.source}, ${c.date}). Implication: ${c.implication}\n`;
      });
    }
    if (research?.industryTrends?.length) {
      researchContext += '\nINDUSTRY AI TRENDS:\n';
      research.industryTrends.forEach((t) => {
        researchContext += `- ${t.trend}: ${t.relevance} (${t.source})\n`;
      });
    }
    if (research?.competitivePositionNote) {
      researchContext += `\nCOMPETITIVE POSITION ANALYSIS:\n${research.competitivePositionNote}\n`;
    }
    if (research?.aiInvestments?.length) {
      researchContext += '\nKNOWN AI INVESTMENTS IN INDUSTRY:\n';
      research.aiInvestments.slice(0, 5).forEach((inv) => {
        researchContext += `- [${inv.category}] ${inv.description}${inv.amount ? ` ($${inv.amount})` : ''} (${inv.source})\n`;
      });
    }

    const prompt = `You are an AI maturity analyst. Estimate the competitive positioning of 5 anonymous competitors in the ${industry.replace(/_/g, ' ')} industry on a 2x2 matrix.

The axes are:
- AI Capability (0-100): How effectively the organization adopts and integrates AI tools into workflows
- Organizational Readiness (0-100): Governance structures, decision velocity, and economic translation capabilities

The assessed company scores: Capability=${Math.round(capScore)}, Readiness=${Math.round(readyScore)}.

Use these data sources to estimate realistic competitor positions:
1. McKinsey 2024 Global AI Survey industry benchmarks
2. BCG AI Advantage Report peer analytics
3. Gartner industry maturity curves
4. Any specific competitor intelligence below
${researchContext || '\nNo company-specific competitor data available. Use industry benchmarks only.'}

Return ONLY valid JSON - an array of exactly 5 competitors:
[
  { "label": "Comp. A", "capability": 75, "readiness": 70, "rationale": "Industry leader based on..." },
  { "label": "Comp. B", "capability": 60, "readiness": 55, "rationale": "..." },
  ...
]

Rules:
- Positions must reflect realistic industry distribution (not random)
- At least one competitor should be in the upper-right (leader)
- At least one should be in lower-left (laggard)
- Spread should reflect actual industry AI maturity variance
- If competitor intelligence is available, use it to place specific competitors more accurately
- Rationale must cite the data source informing the placement
- Labels must be Comp. A through Comp. E (anonymized)`;

    const response = await client.messages.create({
      ...FAST_CALL,
      max_tokens: maxTokens(1024),
      system: `You are an AI industry analyst. Respond ONLY with valid JSON array. No markdown, no explanation.\n\n${NO_EM_DASH_DIRECTIVE}`,
      messages: [{ role: 'user', content: prompt }],
    });

    const text = response.content
      .filter((block): block is Anthropic.TextBlock => block.type === 'text')
      .map((block) => block.text)
      .join('');

    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (!jsonMatch) return [];

    // Strip em dashes from any string fields in the JSON before parsing
    const parsed = JSON.parse(stripEmDash(jsonMatch[0])) as CompetitorPosition[];
    return parsed.filter(c => c.label && typeof c.capability === 'number' && typeof c.readiness === 'number').slice(0, 5);
  } catch (err) {
    console.error('[Report] Competitor position generation failed:', err);
    return []; // Fallback to static benchmarks on frontend
  }
}
