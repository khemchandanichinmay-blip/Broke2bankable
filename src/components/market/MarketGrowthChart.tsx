import { useState } from "react";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Info } from "lucide-react";
import type { MarketAnalysisReport } from "../../types/market";
import {
  DataStatusText,
  formatShortInrCrore,
  formatShortUsdMillion,
  formatSignedPct,
} from "./marketUi";

interface MarketGrowthChartProps {
  report: MarketAnalysisReport;
}

export function MarketGrowthChart({ report }: MarketGrowthChartProps) {
  const { growth } = report;
  const [currency, setCurrency] = useState<"INR" | "USD">("INR");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const sizePoints = growth.series.filter((pt) =>
    currency === "INR" ? pt.valueInrCrore !== null : pt.valueUsdMillion !== null
  );
  const yoyPoints = growth.series.filter((pt) => pt.yoyGrowthPct !== null);

  const activePoint =
    activeIndex !== null && sizePoints[activeIndex]
      ? sizePoints[activeIndex]
      : sizePoints[sizePoints.length - 1] || null;

  const trendMeta = (() => {
    switch (growth.trendDirection) {
      case "accelerating":
        return {
          label: "Accelerating",
          color: "text-emerald-300",
          Icon: ArrowUpRight,
        };
      case "declining":
        return {
          label: "Declining",
          color: "text-red-300",
          Icon: ArrowDownRight,
        };
      case "stable":
        return {
          label: "Stable",
          color: "text-[#4ADE80]",
          Icon: ArrowRight,
        };
      default:
        return {
          label: "Uncertain",
          color: "text-[#FCD34D]",
          Icon: Info,
        };
    }
  })();
  const TrendIcon = trendMeta.Icon;

  // SVG Line Chart geometry (Market Size: Historical vs Current vs Projected)
  const w = 680;
  const h = 250;
  const padL = 62;
  const padR = 24;
  const padT = 26;
  const padB = 38;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;

  const values = sizePoints.map((pt) =>
    currency === "INR" ? Number(pt.valueInrCrore) : Number(pt.valueUsdMillion)
  );
  const rawMax = values.length > 0 ? Math.max(...values) : 100;
  const rawMin = values.length > 0 ? Math.min(...values) : 0;
  const maxVal = rawMax <= 0 ? 100 : rawMax * 1.15;
  const minVal = Math.max(0, rawMin * 0.72);
  const span = Math.max(1, maxVal - minVal);

  const xFor = (i: number) =>
    sizePoints.length <= 1 ? padL + innerW / 2 : padL + (i / (sizePoints.length - 1)) * innerW;
  const yFor = (val: number) => padT + innerH - ((val - minVal) / span) * innerH;

  // Split polyline into historical+current (solid cyan) and projected (dashed amber)
  const projectedStartIdx = sizePoints.findIndex((p) => p.kind === "projected");
  const histEndIdx =
    projectedStartIdx === -1
      ? sizePoints.length - 1
      : Math.max(0, projectedStartIdx - 1);

  const histPath = sizePoints
    .slice(0, histEndIdx + 1)
    .map((pt, i) => {
      const v = currency === "INR" ? Number(pt.valueInrCrore) : Number(pt.valueUsdMillion);
      return `${i === 0 ? "M" : "L"} ${xFor(i).toFixed(1)} ${yFor(v).toFixed(1)}`;
    })
    .join(" ");

  const projPoints =
    projectedStartIdx >= 0 ? sizePoints.slice(histEndIdx) : [];
  const projPath = projPoints
    .map((pt, offset) => {
      const idx = histEndIdx + offset;
      const v = currency === "INR" ? Number(pt.valueInrCrore) : Number(pt.valueUsdMillion);
      return `${offset === 0 ? "M" : "L"} ${xFor(idx).toFixed(1)} ${yFor(v).toFixed(1)}`;
    })
    .join(" ");

  const fullAreaPath =
    sizePoints.length > 1
      ? [
          ...sizePoints.map((pt, i) => {
            const v = currency === "INR" ? Number(pt.valueInrCrore) : Number(pt.valueUsdMillion);
            return `${i === 0 ? "M" : "L"} ${xFor(i).toFixed(1)} ${yFor(v).toFixed(1)}`;
          }),
          `L ${xFor(sizePoints.length - 1).toFixed(1)} ${(padT + innerH).toFixed(1)}`,
          `L ${xFor(0).toFixed(1)} ${(padT + innerH).toFixed(1)}`,
          "Z",
        ].join(" ")
      : "";

  const yTicks = [0, 0.33, 0.66, 1].map((t) => minVal + t * span);

  // SVG Bar Chart geometry (YoY Growth % strictly separate from CAGR)
  const bw = 680;
  const bh = 185;
  const bPadL = 50;
  const bPadR = 20;
  const bPadT = 24;
  const bPadB = 34;
  const bInnerW = bw - bPadL - bPadR;
  const bInnerH = bh - bPadT - bPadB;

  const yoyVals = yoyPoints.map((p) => Number(p.yoyGrowthPct));
  const yoyMax = Math.max(5, ...yoyVals, 0) * 1.2;
  const yoyMin = Math.min(0, ...yoyVals) * 1.2;
  const yoySpan = Math.max(1, yoyMax - yoyMin);
  const zeroY = bPadT + ((yoyMax - 0) / yoySpan) * bInnerH;

  const formatVal = (v: number | null) =>
    currency === "INR" ? formatShortInrCrore(v) : formatShortUsdMillion(v);

  return (
    <div className="space-y-6">
      {/* Section 3: YoY Growth vs CAGR Summary + Trend Indicator */}
      <section
        id="mi-section-growth"
        className="rounded-2xl bg-[#08130E]/85 border border-[#194230] overflow-hidden"
      >
        <div className="px-5 sm:px-6 py-5 border-b border-[#143325] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-extrabold text-white">
              03. Year-on-Year Growth vs CAGR
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Single-year YoY changes and multi-year compound growth (CAGR) are reported separately.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-sm font-bold shrink-0">
            <TrendIcon className={`w-4 h-4 ${trendMeta.color}`} />
            <span className={trendMeta.color}>{trendMeta.label} Market</span>
          </div>
        </div>

        {/* Four separated metrics so YoY and CAGR are never confused */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#143325]">
          <div className="p-5">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-xs text-slate-400">Latest YoY growth</p>
              <DataStatusText status={growth.latestYoyStatus} />
            </div>
            <p className="mt-1.5 font-mono text-2xl font-bold text-white tabular-nums">
              {formatSignedPct(growth.latestYoyPct)}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {growth.latestYoyPeriod} (single-year change)
            </p>
          </div>

          <div className="p-5">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-xs text-slate-400">Historical CAGR</p>
              <DataStatusText status={growth.historicalCagrStatus} />
            </div>
            <p className="mt-1.5 font-mono text-2xl font-bold text-[#4ADE80] tabular-nums">
              {formatSignedPct(growth.historicalCagrPct)}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {growth.historicalCagrPeriod} (annualized)
            </p>
          </div>

          <div className="p-5">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-xs text-slate-400">Projected CAGR</p>
              <DataStatusText status={growth.forecastCagrStatus} />
            </div>
            <p className="mt-1.5 font-mono text-2xl font-bold text-[#FBBF24] tabular-nums">
              {formatSignedPct(growth.forecastCagrPct)}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {growth.forecastCagrPeriod} (forecast)
            </p>
          </div>

          <div className="p-5">
            <p className="text-xs text-slate-400">Momentum outlook</p>
            <p className={`mt-1.5 font-display text-lg font-bold ${trendMeta.color}`}>
              {trendMeta.label}
            </p>
            <p className="mt-1 text-xs text-slate-300 leading-relaxed line-clamp-3">
              {growth.trendExplanation || "Direction assessed from available growth rates."}
            </p>
          </div>
        </div>

        <div className="px-5 sm:px-6 py-3 bg-[#050C09] border-t border-[#143325] text-xs text-slate-300">
          <strong className="text-slate-100">YoY vs CAGR:</strong>{" "}
          {growth.yoyVsCagrNote}
        </div>
      </section>

      {/* Section 4: Historical vs Future Market Size Projections + YoY Comparison */}
      <section
        id="mi-section-projections"
        className="rounded-2xl bg-[#08130E]/85 border border-[#194230] p-5 sm:p-6 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-extrabold text-white">
              04. Historical Market Size &amp; Future Projections
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Hover or tap any year to inspect market value, YoY growth %, and verification status.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-3 text-[11px] text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-[#00E676] inline-block" />
                Historical / Current
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 border-t-2 border-dashed border-[#F59E0B] inline-block" />
                Projected
              </span>
            </div>

            <div className="inline-flex p-0.5 rounded-lg bg-[#050C09] border border-[#194230]">
              {(["INR", "USD"] as const).map((curr) => (
                <button
                  key={curr}
                  type="button"
                  onClick={() => setCurrency(curr)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-mono font-bold transition-colors cursor-pointer ${
                    currency === curr
                      ? "bg-[#113224] text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {curr}
                </button>
              ))}
            </div>
          </div>
        </div>

        {sizePoints.length === 0 ? (
          <div className="rounded-xl bg-[#050C09] border border-[#143325] p-6 text-center text-xs text-slate-400">
            Reliable numerical year-by-year market size data was unavailable for this niche in {currency}. See the trend explanation and research sources below.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-9">
              <svg
                viewBox={`0 0 ${w} ${h}`}
                className="w-full h-auto bg-[#050C09] rounded-xl border border-[#143325]"
                role="img"
                aria-label={`Historical and projected market size chart in ${currency}`}
              >
                <defs>
                  <linearGradient id="miAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#00E676" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#00E676" stopOpacity="0.01" />
                  </linearGradient>
                </defs>

                {/* Shaded projection zone */}
                {projectedStartIdx > 0 && (
                  <rect
                    x={xFor(histEndIdx)}
                    y={padT}
                    width={Math.max(0, w - padR - xFor(histEndIdx))}
                    height={innerH}
                    fill="rgba(245, 158, 11, 0.06)"
                  />
                )}

                {/* Horizontal gridlines & Y labels */}
                {yTicks.map((tick, idx) => {
                  const y = yFor(tick);
                  return (
                    <g key={idx}>
                      <line
                        x1={padL}
                        x2={w - padR}
                        y1={y}
                        y2={y}
                        stroke="#133023"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={padL - 8}
                        y={y + 4}
                        textAnchor="end"
                        fontSize="10"
                        fill="#94A3B8"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {formatVal(tick)}
                      </text>
                    </g>
                  );
                })}

                {fullAreaPath && <path d={fullAreaPath} fill="url(#miAreaGrad)" />}

                {histPath && (
                  <path
                    d={histPath}
                    fill="none"
                    stroke="#00E676"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {projPath && (
                  <path
                    d={projPath}
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="2.5"
                    strokeDasharray="6 4"
                    strokeLinecap="round"
                  />
                )}

                {/* Data points with hover/click targets */}
                {sizePoints.map((pt, i) => {
                  const val =
                    currency === "INR"
                      ? Number(pt.valueInrCrore)
                      : Number(pt.valueUsdMillion);
                  const x = xFor(i);
                  const y = yFor(val);
                  const isActive = activePoint?.year === pt.year;
                  const fill =
                    pt.kind === "projected"
                      ? "#F59E0B"
                      : pt.kind === "current"
                        ? "#34D399"
                        : "#00E676";
                  return (
                    <g
                      key={pt.year}
                      onMouseEnter={() => setActiveIndex(i)}
                      onClick={() => setActiveIndex(i)}
                      className="cursor-pointer"
                    >
                      <rect
                        x={x - 18}
                        y={padT}
                        width={36}
                        height={innerH + padB}
                        fill="transparent"
                      />
                      {isActive && (
                        <line
                          x1={x}
                          x2={x}
                          y1={padT}
                          y2={padT + innerH}
                          stroke="#00E676"
                          strokeOpacity="0.35"
                          strokeDasharray="2 2"
                        />
                      )}
                      <circle
                        cx={x}
                        cy={y}
                        r={isActive ? 6 : 4}
                        fill={fill}
                        stroke="#050C09"
                        strokeWidth="2"
                      />
                      <text
                        x={x}
                        y={h - 14}
                        textAnchor="middle"
                        fontSize="10"
                        fill={isActive ? "#FFFFFF" : "#94A3B8"}
                        fontFamily="JetBrains Mono, monospace"
                        fontWeight={isActive ? "700" : "500"}
                      >
                        {pt.year}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Selected Year Detail Readout */}
            <aside className="lg:col-span-3 rounded-xl bg-[#050C09] border border-[#143325] p-4 space-y-2.5 text-xs">
              {activePoint ? (
                <>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-mono text-base font-bold text-white tabular-nums">
                      {activePoint.year}
                    </span>
                    <DataStatusText status={activePoint.dataStatus} />
                  </div>
                  <p className="text-[11px] text-slate-400 capitalize">
                    {activePoint.kind} period
                  </p>
                  <div className="pt-2 border-t border-[#122C20] space-y-1.5 font-mono tabular-nums">
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400 font-sans">Size (INR)</span>
                      <span className="text-white font-semibold">
                        {formatShortInrCrore(activePoint.valueInrCrore)}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400 font-sans">Size (USD)</span>
                      <span className="text-slate-200">
                        {formatShortUsdMillion(activePoint.valueUsdMillion)}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400 font-sans">YoY Change</span>
                      <span
                        className={
                          activePoint.yoyGrowthPct !== null && activePoint.yoyGrowthPct >= 0
                            ? "text-emerald-300 font-semibold"
                            : activePoint.yoyGrowthPct !== null
                              ? "text-red-300 font-semibold"
                              : "text-slate-400"
                        }
                      >
                        {formatSignedPct(activePoint.yoyGrowthPct)}
                      </span>
                    </div>
                  </div>
                  {activePoint.note && (
                    <p className="pt-2 border-t border-[#122C20] text-[11px] text-slate-300 leading-relaxed">
                      {activePoint.note}
                    </p>
                  )}
                </>
              ) : (
                <p className="text-slate-400">Select a year to inspect details.</p>
              )}
            </aside>
          </div>
        )}

        {/* YoY Growth Bar Chart */}
        {yoyPoints.length > 0 && (
          <div className="pt-4 border-t border-[#143325] space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-white">
                Year-on-Year (YoY) Growth Rate Comparison (%)
              </h3>
              <span className="text-[11px] text-slate-400">
                Single-year % change from previous year
              </span>
            </div>

            <svg
              viewBox={`0 0 ${bw} ${bh}`}
              className="w-full h-auto bg-[#050C09] rounded-xl border border-[#143325]"
              role="img"
              aria-label="Year-on-year growth percentage bar chart"
            >
              {/* Baseline 0% */}
              <line
                x1={bPadL}
                x2={bw - bPadR}
                y1={zeroY}
                y2={zeroY}
                stroke="#25694B"
                strokeWidth="1"
              />
              <text
                x={bPadL - 8}
                y={zeroY + 4}
                textAnchor="end"
                fontSize="10"
                fill="#94A3B8"
                fontFamily="JetBrains Mono, monospace"
              >
                0%
              </text>

              {yoyPoints.map((pt, i) => {
                const val = Number(pt.yoyGrowthPct);
                const slotW = bInnerW / yoyPoints.length;
                const barW = Math.min(44, Math.max(18, slotW * 0.56));
                const x = bPadL + slotW * i + (slotW - barW) / 2;
                const valY = bPadT + ((yoyMax - val) / yoySpan) * bInnerH;
                const topY = Math.min(zeroY, valY);
                const height = Math.max(2, Math.abs(valY - zeroY));
                const fill =
                  val < 0
                    ? "#EF4444"
                    : pt.kind === "projected"
                      ? "#F59E0B"
                      : "#00E676";

                return (
                  <g key={pt.year}>
                    <rect
                      x={x}
                      y={topY}
                      width={barW}
                      height={height}
                      rx={3}
                      fill={fill}
                      fillOpacity={pt.kind === "projected" ? 0.85 : 0.95}
                    />
                    <text
                      x={x + barW / 2}
                      y={val >= 0 ? topY - 6 : topY + height + 12}
                      textAnchor="middle"
                      fontSize="10"
                      fill="#ECFDF5"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {val > 0 ? "+" : ""}
                      {val.toFixed(1)}%
                    </text>
                    <text
                      x={x + barW / 2}
                      y={bh - 10}
                      textAnchor="middle"
                      fontSize="10"
                      fill="#94A3B8"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {pt.year}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}

        {/* Tabular Data View for exact auditability */}
        {growth.series.length > 0 && (
          <div className="overflow-x-auto pt-2">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#194230] text-slate-400">
                  <th className="py-2.5 pr-4 font-semibold">Year</th>
                  <th className="py-2.5 pr-4 font-semibold">Period</th>
                  <th className="py-2.5 pr-4 font-semibold text-right">Size (INR)</th>
                  <th className="py-2.5 pr-4 font-semibold text-right">Size (USD)</th>
                  <th className="py-2.5 pr-4 font-semibold text-right">YoY %</th>
                  <th className="py-2.5 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#122C20]">
                {growth.series.map((pt) => (
                  <tr
                    key={pt.year}
                    onClick={() => {
                      const idx = sizePoints.findIndex((p) => p.year === pt.year);
                      if (idx >= 0) setActiveIndex(idx);
                    }}
                    className="hover:bg-[#0C1F17]/50 transition-colors cursor-pointer"
                  >
                    <td className="py-2.5 pr-4 font-mono font-semibold text-white tabular-nums">
                      {pt.year}
                    </td>
                    <td className="py-2.5 pr-4 text-slate-300 capitalize">
                      {pt.kind}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-right text-slate-100 tabular-nums">
                      {formatShortInrCrore(pt.valueInrCrore)}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-right text-slate-300 tabular-nums">
                      {formatShortUsdMillion(pt.valueUsdMillion)}
                    </td>
                    <td
                      className={`py-2.5 pr-4 font-mono text-right tabular-nums ${
                        pt.yoyGrowthPct !== null && pt.yoyGrowthPct >= 0
                          ? "text-emerald-300"
                          : pt.yoyGrowthPct !== null
                            ? "text-red-300"
                            : "text-slate-400"
                      }`}
                    >
                      {formatSignedPct(pt.yoyGrowthPct)}
                    </td>
                    <td className="py-2.5">
                      <DataStatusText status={pt.dataStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
