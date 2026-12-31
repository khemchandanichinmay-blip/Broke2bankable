import { useState } from "react";
import { AlertTriangle, ChevronDown, ChevronUp } from "lucide-react";
import type { MarketAnalysisReport, MarketSizeMetric } from "../../types/market";
import { DataStatusText, formatReportDate } from "./marketUi";

interface MarketOverviewProps {
  report: MarketAnalysisReport;
}

export function MarketOverview({ report }: MarketOverviewProps) {
  const [expandedMetric, setExpandedMetric] = useState<string | null>("TAM");

  const metrics: MarketSizeMetric[] = [
    report.marketSizing.tam,
    report.marketSizing.sam,
    report.marketSizing.som,
    report.marketSizing.localMarket,
  ];

  const geoLabel = [report.input.city, report.input.state, report.input.country]
    .filter(Boolean)
    .join(", ");

  const verdictTone =
    report.overview.productDemandVerdict === "Sufficient Demand"
      ? "text-emerald-300"
      : report.overview.productDemandVerdict === "Niche / Emerging"
        ? "text-[#4ADE80]"
        : report.overview.productDemandVerdict === "Crowded / Cautious"
          ? "text-red-300"
          : "text-[#FCD34D]";

  return (
    <div className="space-y-7">
      {/* Section 1: Market Overview */}
      <section
        id="mi-section-overview"
        className="rounded-2xl bg-gradient-to-br from-[#0B241A] via-[#081711] to-[#07110D] border border-[#1E523B] p-6 sm:p-8"
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300">
          <span>
            {report.input.analysisScope === "product"
              ? "Product Market Analysis"
              : "Industry Overview"}
          </span>
          <span aria-hidden="true">·</span>
          <span>{report.input.industry}</span>
          <span aria-hidden="true">·</span>
          <span>{geoLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            Generated {formatReportDate(report.generatedAt)}
          </span>
        </div>

        <h2 className="mt-3 font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight text-balance">
          {report.overview.headline}
        </h2>

        <p className="mt-3 text-sm sm:text-[15px] text-slate-200 leading-relaxed max-w-3xl">
          {report.overview.executiveSummary}
        </p>

        {/* Key Overview Strip */}
        <div className="mt-6 pt-5 border-t border-white/15 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="text-xs text-slate-400">
              Current market size ({report.overview.currentMarketYear})
            </p>
            <p className="mt-1 font-mono text-xl font-bold text-white tabular-nums">
              {report.overview.currentMarketSizeInr}
            </p>
            <p className="mt-0.5 text-xs text-slate-300 font-mono tabular-nums">
              {report.overview.currentMarketSizeUsd}{" "}
              <span aria-hidden="true">·</span>{" "}
              <DataStatusText status={report.overview.currentMarketStatus} />
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-400">Demand verdict</p>
            <p className={`mt-1 font-display text-lg font-bold ${verdictTone}`}>
              {report.overview.productDemandVerdict}
            </p>
            <p className="mt-0.5 text-xs text-slate-300 line-clamp-2">
              {report.overview.productDemandSummary || "Based on grounded signals."}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-400">Opportunity score</p>
            <p className="mt-1 font-mono text-xl font-bold text-[#FBBF24] tabular-nums">
              {report.opportunityScore.overallScore} / 100
            </p>
            <p className="mt-0.5 text-xs text-slate-300">
              {report.opportunityScore.overallLabel}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-400">Grounding &amp; FX rate</p>
            <p className="mt-1 text-sm font-semibold text-white">
              {report.groundingAvailable
                ? `${report.sources.filter((s) => s.verifiedViaSearch).length} web citations`
                : "No live web links"}
            </p>
            <p className="mt-0.5 text-xs text-slate-300 font-mono tabular-nums">
              1 USD ≈ ₹{report.fxRateInrPerUsd}
            </p>
          </div>
        </div>

        {/* Data quality & limitations notice */}
        <div className="mt-5 pt-4 border-t border-white/10 text-xs text-slate-300 space-y-1.5">
          <p>{report.dataQualityNote}</p>
          {report.dataLimitations.length > 0 && (
            <div className="flex items-start gap-2 text-[#FDE68A] pt-1">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#F59E0B]" />
              <span>
                Limitations: {report.dataLimitations.join(" · ")}
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Section 2: TAM / SAM / SOM & Local Market */}
      <section
        id="mi-section-sizing"
        className="rounded-2xl bg-[#08130E]/85 border border-[#194230] overflow-hidden"
      >
        <div className="px-5 sm:px-6 py-5 border-b border-[#143325] flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-extrabold text-white">
              02. Market Size — TAM / SAM / SOM &amp; Local Opportunity
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Expand any tier to inspect the exact calculation methodology, assumptions, and data verification status.
            </p>
          </div>
          <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
            INR &amp; USD (₹{report.fxRateInrPerUsd}/USD)
          </span>
        </div>

        {/* Visual Funnel Proportion Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-[#143325]">
          {metrics.map((m) => {
            const isExpanded = expandedMetric === m.label;
            const barWidth =
              m.label === "TAM"
                ? "100%"
                : m.label === "SAM"
                  ? "62%"
                  : m.label === "SOM"
                    ? "28%"
                    : "44%";
            const barColor =
              m.label === "TAM"
                ? "bg-[#00E676]"
                : m.label === "SAM"
                  ? "bg-[#10B981]"
                  : m.label === "SOM"
                    ? "bg-[#F59E0B]"
                    : "bg-emerald-400";

            return (
              <div key={m.label} className="p-5 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#4ADE80]">
                      {m.label}
                    </span>
                    <DataStatusText status={m.dataStatus} />
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">{m.fullName}</p>

                  <p className="mt-3 font-mono text-xl font-bold text-white tabular-nums">
                    {m.inrDisplay}
                  </p>
                  <p className="font-mono text-xs text-slate-300 tabular-nums mt-0.5">
                    {m.usdDisplay} <span aria-hidden="true">·</span> {m.year}
                  </p>

                  <div className="mt-3 h-1.5 w-full rounded-full bg-[#050C09] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${barColor}`}
                      style={{ width: barWidth }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setExpandedMetric(isExpanded ? null : m.label)}
                  className="inline-flex items-center justify-between text-xs font-medium text-slate-300 hover:text-white pt-2 border-t border-[#122C20] cursor-pointer"
                >
                  <span>{isExpanded ? "Hide methodology" : "How estimated"}</span>
                  {isExpanded ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {/* Expanded Methodology Panel */}
        {expandedMetric && (() => {
          const active = metrics.find((x) => x.label === expandedMetric);
          if (!active) return null;
          return (
            <div className="px-5 sm:px-6 py-5 bg-[#050C09] border-t border-[#143325] space-y-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display text-sm font-bold text-white">
                  {active.label} — {active.fullName}
                </span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <DataStatusText status={active.dataStatus} />
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="font-mono text-slate-400">{active.year}</span>
              </div>

              <p className="text-slate-200 leading-relaxed max-w-4xl">
                {active.methodology}
              </p>

              {active.assumptions.length > 0 && (
                <div>
                  <p className="text-slate-400 font-semibold mb-1.5">Key assumptions</p>
                  <ul className="space-y-1 text-slate-300 list-disc list-inside">
                    {active.assumptions.map((a, idx) => (
                      <li key={idx}>{a}</li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="text-[11px] text-slate-400 pt-1">
                Basis: {active.sourceNote}
              </p>
            </div>
          );
        })()}

        {report.marketSizing.estimationNotes && (
          <div className="px-5 sm:px-6 py-3.5 bg-[#07110D] border-t border-[#143325] text-xs text-slate-300">
            <strong className="text-slate-100">Methodology note:</strong>{" "}
            {report.marketSizing.estimationNotes}
          </div>
        )}
      </section>
    </div>
  );
}
