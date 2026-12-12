"use client";

// =============================================================================
// RLK AI Diagnostic. Shareable Scorecard
// =============================================================================
// A one-page scorecard rendered as pure SVG and downloaded as a PNG. This is
// the artifact people paste into Slack and board decks, so it carries the
// score, the archetype, the five bars, the industry position, the value
// range, and the wordmark. Pure SVG text (no foreignObject) keeps the
// canvas serialization dependable across browsers with zero dependencies.
// =============================================================================

import { useCallback, useRef } from "react";
import type { DiagnosticResult } from "@/types/diagnostic";
import { INDUSTRY_BENCHMARKS } from "@/lib/diagnostic/scoring";

const W = 1200;
const H = 1500;

const NAVY = "#0B1D3A";
const SECONDARY = "#364E6E";
const TERTIARY = "#6B7F99";
const ACCENT = "#A8B5C4";
const LIGHT = "#CED5DD";
const OFFWHITE = "#F7F8FA";

const FONT = "Inter, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif";

function dimLabel(d: string): string {
  return d
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function fmtUSDShort(n: number): string {
  if (n >= 1_000_000_000) return `$${(n / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}B`;
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1_000) return `$${Math.round(n / 1_000)}K`;
  return `$${Math.round(n)}`;
}

// Wrap a string to lines of roughly maxChars, breaking on spaces.
function wrap(text: string, maxChars: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    if ((line + " " + w).trim().length > maxChars) {
      if (line) lines.push(line.trim());
      line = w;
    } else {
      line = line + " " + w;
    }
  }
  if (line.trim()) lines.push(line.trim());
  return lines;
}

export default function ScorecardDownload({ result }: { result: DiagnosticResult }) {
  const svgRef = useRef<SVGSVGElement>(null);

  const download = useCallback(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const xml = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const img = document.createElement("img");
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = W * 2;
      canvas.height = H * 2;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.scale(2, 2);
      ctx.drawImage(img, 0, 0, W, H);
      URL.revokeObjectURL(url);
      const a = document.createElement("a");
      const company = result.companyProfile.companyName.replace(/[^A-Za-z0-9]+/g, "-");
      a.download = `RLK-AI-Scorecard-${company}.png`;
      a.href = canvas.toDataURL("image/png");
      a.click();
    };
    img.src = url;
  }, [result]);

  const bench = INDUSTRY_BENCHMARKS[result.companyProfile.industry];
  const gapTotal = result.visibilityGap?.total ?? 0;
  const scoreX = 96;

  // Dimension bars geometry
  const barsTop = 720;
  const barRowH = 92;
  const barMaxW = 700;

  // Industry comparison marker positions (0-100 across barMaxW)
  const posOf = (v: number) => scoreX + (Math.min(100, Math.max(0, v)) / 100) * (W - scoreX * 2);

  const archetypeLines = result.archetype ? wrap(result.archetype.line, 58) : [];

  return (
    <div className="flex items-center gap-3">
      {/* Hidden render surface for the download */}
      <div className="sr-only" aria-hidden="true">
        <svg
          ref={svgRef}
          xmlns="http://www.w3.org/2000/svg"
          viewBox={`0 0 ${W} ${H}`}
          width={W}
          height={H}
        >
          {/* Canvas */}
          <rect width={W} height={H} fill="#FFFFFF" />
          {/* Top brand band: five-segment gradient bar */}
          {[NAVY, SECONDARY, TERTIARY, ACCENT, LIGHT].map((c, i) => (
            <rect key={c} x={(W / 5) * i} y={0} width={W / 5} height={10} fill={c} />
          ))}

          {/* Header */}
          <text x={scoreX} y={92} fontFamily={FONT} fontSize={22} fontWeight={700} letterSpacing="6" fill={NAVY}>
            RLK AI DIAGNOSTIC
          </text>
          <text x={W - scoreX} y={92} textAnchor="end" fontFamily={FONT} fontSize={20} fill={TERTIARY}>
            {new Date(result.completedAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
          </text>
          <line x1={scoreX} y1={118} x2={W - scoreX} y2={118} stroke={LIGHT} strokeWidth={2} />

          {/* Company */}
          <text x={scoreX} y={190} fontFamily={FONT} fontSize={44} fontWeight={700} fill={NAVY}>
            {result.companyProfile.companyName}
          </text>
          <text x={scoreX} y={228} fontFamily={FONT} fontSize={22} fill={TERTIARY}>
            {bench?.label ?? ""} · AI Readiness Scorecard
          </text>

          {/* Score block */}
          <text x={scoreX} y={400} fontFamily={FONT} fontSize={170} fontWeight={700} fill={NAVY}>
            {result.overallScore}
          </text>
          <text x={scoreX + (String(result.overallScore).length === 2 ? 200 : String(result.overallScore).length === 3 ? 295 : 105)} y={400} fontFamily={FONT} fontSize={40} fill={TERTIARY}>
            /100
          </text>
          <text x={scoreX} y={452} fontFamily={FONT} fontSize={28} fontWeight={600} fill={SECONDARY}>
            Stage {result.stageClassification.primaryStage}: {result.stageClassification.stageName}
          </text>

          {/* Archetype */}
          {result.archetype && (
            <g>
              <text x={scoreX} y={528} fontFamily={FONT} fontSize={18} fontWeight={700} letterSpacing="4" fill={TERTIARY}>
                YOUR PATTERN
              </text>
              <text x={scoreX} y={572} fontFamily={FONT} fontSize={34} fontWeight={700} fill={NAVY}>
                {result.archetype.name}
              </text>
              {archetypeLines.map((line, i) => (
                <text key={i} x={scoreX} y={608 + i * 30} fontFamily={FONT} fontSize={22} fill={SECONDARY}>
                  {line}
                </text>
              ))}
            </g>
          )}

          {/* Dimension bars */}
          {result.dimensionScores.map((ds, i) => {
            const y = barsTop + i * barRowH;
            const notVisible = ds.questionCount === 0;
            const w = notVisible ? 0 : (ds.normalizedScore / 100) * barMaxW;
            return (
              <g key={ds.dimension}>
                <text x={scoreX} y={y} fontFamily={FONT} fontSize={22} fontWeight={600} fill={NAVY}>
                  {dimLabel(ds.dimension)}
                </text>
                <text x={scoreX + barMaxW + 60} y={y} textAnchor="end" fontFamily={FONT} fontSize={22} fontWeight={700} fill={notVisible ? TERTIARY : NAVY}>
                  {notVisible ? "Not visible yet" : ds.normalizedScore}
                </text>
                <rect x={scoreX} y={y + 14} width={barMaxW + 60} height={16} fill={OFFWHITE} stroke={LIGHT} strokeWidth={1} strokeDasharray={notVisible ? "5,4" : undefined} />
                {!notVisible && (
                  <rect x={scoreX} y={y + 14} width={Math.max(4, w)} height={16} fill={NAVY} />
                )}
              </g>
            );
          })}

          {/* Industry comparison rail */}
          {bench && (
            <g>
              <text x={scoreX} y={barsTop + 5 * barRowH + 12} fontFamily={FONT} fontSize={18} fontWeight={700} letterSpacing="4" fill={TERTIARY}>
                WHERE THAT LANDS
              </text>
              <line x1={scoreX} y1={barsTop + 5 * barRowH + 38} x2={W - scoreX} y2={barsTop + 5 * barRowH + 38} stroke={LIGHT} strokeWidth={4} />
              {/* markers */}
              <g>
                <circle cx={posOf(bench.avgScore)} cy={barsTop + 5 * barRowH + 38} r={9} fill={ACCENT} />
                <text x={posOf(bench.avgScore)} y={barsTop + 5 * barRowH + 82} textAnchor="middle" fontFamily={FONT} fontSize={19} fill={TERTIARY}>
                  Industry avg {bench.avgScore}
                </text>
              </g>
              <g>
                <circle cx={posOf(bench.topQuartile)} cy={barsTop + 5 * barRowH + 38} r={9} fill={SECONDARY} />
                <text x={posOf(bench.topQuartile)} y={barsTop + 5 * barRowH + 10} textAnchor="middle" fontFamily={FONT} fontSize={19} fill={SECONDARY}>
                  Top quartile {bench.topQuartile}
                </text>
              </g>
              <g>
                <rect x={posOf(result.overallScore) - 3} y={barsTop + 5 * barRowH + 16} width={6} height={44} fill={NAVY} />
                <text x={posOf(result.overallScore)} y={barsTop + 5 * barRowH + 106} textAnchor="middle" fontFamily={FONT} fontSize={21} fontWeight={700} fill={NAVY}>
                  You {result.overallScore}
                </text>
              </g>
              <text x={W - scoreX} y={barsTop + 5 * barRowH + 134} textAnchor="end" fontFamily={FONT} fontSize={15} fill={ACCENT}>
                Benchmarks modeled from published industry research
              </text>
            </g>
          )}

          {/* Value band */}
          <rect x={0} y={H - 170} width={W} height={118} fill={NAVY} />
          <text x={scoreX} y={H - 124} fontFamily={FONT} fontSize={18} fontWeight={700} letterSpacing="4" fill={ACCENT}>
            ESTIMATED UNREALIZED VALUE
          </text>
          <text x={scoreX} y={H - 76} fontFamily={FONT} fontSize={40} fontWeight={700} fill="#FFFFFF">
            {fmtUSDShort(result.economicEstimate.unrealizedValueLow)} to {fmtUSDShort(result.economicEstimate.unrealizedValueHigh)} per year
          </text>
          {gapTotal > 0 && (
            <text x={W - scoreX} y={H - 76} textAnchor="end" fontFamily={FONT} fontSize={20} fill={ACCENT}>
              {gapTotal} visibility gap{gapTotal === 1 ? "" : "s"} identified
            </text>
          )}

          {/* Footer */}
          <text x={scoreX} y={H - 20} fontFamily={FONT} fontSize={18} fontWeight={700} letterSpacing="3" fill={TERTIARY}>
            DIAGNOSTIC.RLKCONSULTINGCO.COM
          </text>
          <text x={W - scoreX} y={H - 20} textAnchor="end" fontFamily={FONT} fontSize={18} fill={TERTIARY}>
            Free · 22 questions · About 8 minutes
          </text>
        </svg>
      </div>

      <button
        onClick={download}
        className="inline-flex items-center gap-2 bg-white border border-light px-5 py-2.5 text-sm font-semibold text-navy hover:border-accent transition-colors"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
        </svg>
        Download scorecard
      </button>
    </div>
  );
}
