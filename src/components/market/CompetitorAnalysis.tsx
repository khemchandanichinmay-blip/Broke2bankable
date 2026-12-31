import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { MarketAnalysisReport } from "../../types/market";
import { DataStatusText } from "./marketUi";

interface CompetitorAnalysisProps {
  report: MarketAnalysisReport;
}

export function CompetitorAnalysis({ report }: CompetitorAnalysisProps) {
  const { competitors } = report;
  const [selectedName, setSelectedName] = useState<string | null>(
    competitors.entries[0]?.name ?? null
  );

  // Positioning Map SVG (qualitative 0–100: X = affordability, Y = niche specialization)
  const mapW = 540;
  const mapH = 260;
  const pad = 42;
  const innerW = mapW - pad * 2;
  const innerH = mapH - pad * 2;

  return (
    <section
      id="mi-section-competitors"
      className="rounded-2xl bg-[#08130E]/85 border border-[#194230] overflow-hidden"
    >
      <div className="px-5 sm:px-6 py-5 border-b border-[#143325]">
        <h2 className="font-display text-lg font-extrabold text-white">
          06. Competitor Intelligence &amp; Positioning Map
        </h2>
        <p className="text-xs text-slate-300 mt-1 max-w-3xl leading-relaxed">
          {competitors.summary ||
            "Publicly observable competitors operating in this category. Undisclosed financials, market shares, and private pricing are omitted rather than estimated."}
        </p>
      </div>

      {competitors.entries.length === 0 ? (
        <div className="p-6 text-xs text-slate-400">
          No verified competitor entries were returned for this niche. Add known local competitors in the Research Brief and re-run to compare them side by side.
        </div>
      ) : (
        <div className="p-5 sm:p-6 space-y-6">
          {/* Interactive Comparison Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs min-w-[760px]">
              <thead>
                <tr className="border-b border-[#194230] text-slate-400">
                  <th className="py-2.5 pr-4 font-semibold">Company / Brand</th>
                  <th className="py-2.5 pr-4 font-semibold">Offering</th>
                  <th className="py-2.5 pr-4 font-semibold">Target Audience</th>
                  <th className="py-2.5 pr-4 font-semibold">Pricing &amp; Model</th>
                  <th className="py-2.5 pr-4 font-semibold">Positioning</th>
                  <th className="py-2.5 font-semibold text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#122C20]">
                {competitors.entries.map((c) => {
                  const isOpen = selectedName === c.name;
                  return (
                    <tr
                      key={c.name}
                      onClick={() => setSelectedName(isOpen ? null : c.name)}
                      className={`cursor-pointer transition-colors align-top ${
                        isOpen ? "bg-[#0C1F17]/80" : "hover:bg-[#0C1F17]/40"
                      }`}
                    >
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-white">{c.name}</p>
                        <div className="mt-0.5">
                          <DataStatusText status={c.dataStatus} />
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-slate-300 max-w-[200px]">
                        {c.offering}
                      </td>
                      <td className="py-3 pr-4 text-slate-300 max-w-[160px]">
                        {c.targetAudience}
                      </td>
                      <td className="py-3 pr-4 text-slate-200 max-w-[180px]">
                        <p>{c.pricingModel}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {c.businessModel}
                        </p>
                      </td>
                      <td className="py-3 pr-4 text-slate-300 max-w-[180px]">
                        {c.marketPositioning}
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 text-[#4ADE80]">
                          {isOpen ? "Hide" : "Inspect"}
                          {isOpen ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Selected Competitor Deep Dive + Qualitative Positioning Map */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start pt-4 border-t border-[#143325]">
            {/* Selected Deep Dive */}
            <div className="lg:col-span-6 space-y-4">
              {(() => {
                const active =
                  competitors.entries.find((e) => e.name === selectedName) ||
                  competitors.entries[0];
                return (
                  <div className="rounded-xl bg-[#050C09] border border-[#143325] p-5 space-y-4 text-xs">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-display text-base font-bold text-white">
                        {active.name}
                      </h3>
                      <DataStatusText status={active.dataStatus} />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <p className="font-semibold text-emerald-300 mb-1.5">
                          Strengths
                        </p>
                        <ul className="space-y-1 text-slate-300 list-disc list-inside">
                          {active.strengths.length > 0 ? (
                            active.strengths.map((s, i) => <li key={i}>{s}</li>)
                          ) : (
                            <li>Not detailed</li>
                          )}
                        </ul>
                      </div>
                      <div>
                        <p className="font-semibold text-red-300 mb-1.5">
                          Weaknesses
                        </p>
                        <ul className="space-y-1 text-slate-300 list-disc list-inside">
                          {active.weaknesses.length > 0 ? (
                            active.weaknesses.map((w, i) => <li key={i}>{w}</li>)
                          ) : (
                            <li>Not detailed</li>
                          )}
                        </ul>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#122C20] space-y-2">
                      <p className="text-slate-300">
                        <strong className="text-white">Competitive advantage:</strong>{" "}
                        {active.competitiveAdvantage}
                      </p>
                      <p className="text-[#FDE68A]">
                        <strong className="text-[#FBBF24]">Startup gap to exploit:</strong>{" "}
                        {active.startupGap}
                      </p>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Qualitative 2x2 Positioning Map */}
            <div className="lg:col-span-6 space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-white">
                  Market Positioning Map (Qualitative)
                </h3>
                <span className="text-[11px] text-slate-400">
                  Click dot to inspect
                </span>
              </div>

              <svg
                viewBox={`0 0 ${mapW} ${mapH}`}
                className="w-full h-auto bg-[#050C09] rounded-xl border border-[#143325]"
                role="img"
                aria-label="Competitor qualitative positioning map comparing affordability and niche specialization"
              >
                {/* Axes & Quadrant Dividers */}
                <line
                  x1={pad}
                  x2={mapW - pad}
                  y1={pad + innerH / 2}
                  y2={pad + innerH / 2}
                  stroke="#133023"
                  strokeDasharray="4 4"
                />
                <line
                  x1={pad + innerW / 2}
                  x2={pad + innerW / 2}
                  y1={pad}
                  y2={mapH - pad}
                  stroke="#133023"
                  strokeDasharray="4 4"
                />
                <rect
                  x={pad}
                  y={pad}
                  width={innerW}
                  height={innerH}
                  fill="none"
                  stroke="#194230"
                />

                {/* Axis labels */}
                <text x={pad} y={mapH - 14} fontSize="10" fill="#94A3B8">
                  Premium / High-ticket
                </text>
                <text
                  x={mapW - pad}
                  y={mapH - 14}
                  textAnchor="end"
                  fontSize="10"
                  fill="#94A3B8"
                >
                  Budget / Affordable →
                </text>
                <text x={pad + 4} y={pad - 10} fontSize="10" fill="#94A3B8">
                  ↑ Specialized Niche
                </text>
                <text
                  x={mapW - pad - 4}
                  y={pad - 10}
                  textAnchor="end"
                  fontSize="10"
                  fill="#FBBF24"
                >
                  Lean Startup White Space Zone
                </text>

                {/* Subtle white-space highlight */}
                <rect
                  x={pad + innerW / 2}
                  y={pad}
                  width={innerW / 2}
                  height={innerH / 2}
                  fill="rgba(245, 158, 11, 0.05)"
                />

                {/* Plot competitors */}
                {competitors.entries.map((c, idx) => {
                  const x = pad + (c.affordabilityScore / 100) * innerW;
                  const y = pad + innerH - (c.focusScore / 100) * innerH;
                  const isActive = selectedName === c.name;
                  return (
                    <g
                      key={c.name}
                      onClick={() => setSelectedName(c.name)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={x}
                        cy={y}
                        r={isActive ? 8 : 6}
                        fill={isActive ? "#F59E0B" : "#00E676"}
                        stroke="#050C09"
                        strokeWidth="2"
                      />
                      <text
                        x={x > mapW - 110 ? x - 11 : x + 11}
                        y={y + (idx % 2 === 0 ? -6 : 12)}
                        textAnchor={x > mapW - 110 ? "end" : "start"}
                        fontSize="10"
                        fill={isActive ? "#FFFFFF" : "#CBD5E1"}
                        fontWeight={isActive ? "700" : "500"}
                      >
                        {c.name.slice(0, 20)}
                      </text>
                    </g>
                  );
                })}
              </svg>

              {competitors.positioningNote && (
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {competitors.positioningNote}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
