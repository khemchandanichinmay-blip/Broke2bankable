import type { MarketAnalysisReport } from "../../types/market";

interface MarketOpportunityScoreProps {
  report: MarketAnalysisReport;
}

export function MarketOpportunityScore({ report }: MarketOpportunityScoreProps) {
  const { opportunityScore } = report;
  const score = Math.max(0, Math.min(100, opportunityScore.overallScore));

  // Crisp semi-circular SVG gauge
  const cx = 130;
  const cy = 118;
  const radius = 88;
  const circumference = Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  const gaugeColor =
    score >= 75
      ? "#34D399"
      : score >= 58
        ? "#00E676"
        : score >= 42
          ? "#F59E0B"
          : "#F87171";

  const ratingTextColor = (label: string) => {
    switch (label) {
      case "Strong":
        return "text-emerald-300";
      case "Moderate":
        return "text-[#4ADE80]";
      case "Challenging":
        return "text-[#FCD34D]";
      default:
        return "text-red-300";
    }
  };

  const barColor = (val: number) => {
    if (val >= 75) return "bg-emerald-400";
    if (val >= 58) return "bg-[#00E676]";
    if (val >= 42) return "bg-[#F59E0B]";
    return "bg-red-400";
  };

  return (
    <section
      id="mi-section-score"
      className="rounded-2xl bg-[#08130E]/85 border border-[#194230] overflow-hidden"
    >
      <div className="px-5 sm:px-6 py-5 border-b border-[#143325]">
        <h2 className="font-display text-lg font-extrabold text-white">
          08. Market Opportunity Score
        </h2>
        <p className="text-xs text-slate-400 mt-0.5">
          {opportunityScore.methodologyNote}
        </p>
      </div>

      <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Visual Radial Gauge */}
        <div className="lg:col-span-4 flex flex-col items-center text-center bg-[#050C09] border border-[#143325] rounded-xl p-6">
          <svg
            viewBox="0 0 260 148"
            className="w-full max-w-[260px] h-auto"
            role="img"
            aria-label={`Market opportunity score ${score} out of 100`}
          >
            {/* Background arc */}
            <path
              d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
              fill="none"
              stroke="#133023"
              strokeWidth="18"
              strokeLinecap="round"
            />
            {/* Value arc */}
            <path
              d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
              fill="none"
              stroke={gaugeColor}
              strokeWidth="18"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
            />
            <text
              x={cx}
              y={cy - 18}
              textAnchor="middle"
              fontSize="40"
              fontWeight="800"
              fill="#FFFFFF"
              fontFamily="JetBrains Mono, monospace"
            >
              {score}
            </text>
            <text
              x={cx}
              y={cy + 4}
              textAnchor="middle"
              fontSize="12"
              fill="#94A3B8"
              fontFamily="JetBrains Mono, monospace"
            >
              out of 100
            </text>
            <text
              x={cx - radius}
              y={cy + 22}
              textAnchor="middle"
              fontSize="10"
              fill="#64748B"
              fontFamily="JetBrains Mono, monospace"
            >
              0
            </text>
            <text
              x={cx + radius}
              y={cy + 22}
              textAnchor="middle"
              fontSize="10"
              fill="#64748B"
              fontFamily="JetBrains Mono, monospace"
            >
              100
            </text>
          </svg>

          <p className="mt-2 font-display text-lg font-extrabold text-white">
            {opportunityScore.overallLabel}
          </p>
          <p className="mt-2 text-xs text-slate-400 leading-relaxed max-w-xs">
            {opportunityScore.disclaimer}
          </p>
        </div>

        {/* 7-Dimension Breakdown */}
        <div className="lg:col-span-8 divide-y divide-[#122C20]">
          {opportunityScore.dimensions.map((dim) => (
            <div key={dim.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="font-semibold text-white">{dim.label}</span>
                  <span className="text-[11px] text-slate-400 font-mono tabular-nums">
                    ({dim.weightPct}% weight)
                  </span>
                </div>
                <div className="flex items-baseline gap-2 font-mono tabular-nums shrink-0">
                  <span className={`text-[11px] font-sans font-medium ${ratingTextColor(dim.ratingLabel)}`}>
                    {dim.ratingLabel}
                  </span>
                  <span className="font-bold text-white">{dim.score}/100</span>
                </div>
              </div>

              <div className="h-2 w-full rounded-full bg-[#050C09] overflow-hidden">
                <div
                  className={`h-full rounded-full ${barColor(dim.score)}`}
                  style={{ width: `${dim.score}%` }}
                />
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                {dim.reasoning}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
