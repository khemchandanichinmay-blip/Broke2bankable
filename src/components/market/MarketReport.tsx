import { ExternalLink, ShieldCheck } from "lucide-react";
import type { MarketAnalysisReport } from "../../types/market";
import { formatReportDate, getSafeExternalUrl } from "./marketUi";

interface MarketReportProps {
  report: MarketAnalysisReport;
}

const SOURCE_CATEGORY_LABEL: Record<string, string> = {
  government: "Government portal",
  regulator: "Regulator",
  research: "Industry research",
  company_report: "Annual report",
  publication: "Publication",
  web: "Web source",
};

function BulletList({
  title,
  items,
  tone = "default",
}: {
  title: string;
  items: string[];
  tone?: "default" | "positive" | "warning";
}) {
  const titleClass =
    tone === "positive"
      ? "text-emerald-300"
      : tone === "warning"
        ? "text-[#FCD34D]"
        : "text-[#4ADE80]";

  return (
    <div className="space-y-2">
      <h3 className={`text-xs font-semibold ${titleClass}`}>{title}</h3>
      {items.length === 0 ? (
        <p className="text-xs text-slate-400">No specific items noted.</p>
      ) : (
        <ul className="space-y-1.5 text-xs text-slate-200 leading-relaxed list-disc list-inside">
          {items.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function MarketIndustryAndDemand({ report }: MarketReportProps) {
  const { industryAnalysis } = report;
  return (
    <div className="space-y-6">
      {/* Section 5: Industry Trends, Opportunities, Regulations & Challenges */}
      <section
        id="mi-section-industry"
        className="rounded-2xl bg-[#08130E]/85 border border-[#194230] overflow-hidden"
      >
        <div className="px-5 sm:px-6 py-5 border-b border-[#143325]">
          <h2 className="font-display text-lg font-extrabold text-white">
            05. Industry Trends, Regulations &amp; Market Reality
          </h2>
          <p className="text-xs text-slate-300 mt-1.5 max-w-4xl leading-relaxed">
            {industryAnalysis.overview}
          </p>
        </div>

        <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-6">
          <BulletList
            title="Major industry trends"
            items={industryAnalysis.majorTrends}
          />
          <BulletList
            title="Emerging opportunities"
            items={industryAnalysis.emergingOpportunities}
            tone="positive"
          />
          <BulletList
            title="Current industry challenges"
            items={industryAnalysis.currentChallenges}
            tone="warning"
          />
          <BulletList
            title="Indian policies & regulations"
            items={industryAnalysis.indiaRegulations}
          />
          <BulletList
            title="Technological developments"
            items={industryAnalysis.techDevelopments}
          />
          <BulletList
            title="Entry barriers for new founders"
            items={industryAnalysis.entryBarriers}
            tone="warning"
          />
        </div>
      </section>

      {/* Section 7: Customer Demand & Seasonal / Local Fit */}
      <section
        id="mi-section-demand"
        className="rounded-2xl bg-[#08130E]/85 border border-[#194230] p-5 sm:p-6 space-y-5"
      >
        <div>
          <h2 className="font-display text-lg font-extrabold text-white">
            07. Customer Demand, Seasonality &amp; Local Viability
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Purchasing behaviour and whether demand in{" "}
            {[report.input.city, report.input.state, report.input.country]
              .filter(Boolean)
              .join(", ")}{" "}
            supports launching this offering.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2 border-t border-[#143325]">
          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold text-[#4ADE80]">
              Demand &amp; purchasing behaviour
            </h3>
            <p className="text-xs text-slate-200 leading-relaxed">
              {industryAnalysis.customerDemandBehaviour || "Insufficient published data; validate locally through buyer interviews."}
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold text-[#FCD34D]">
              Seasonal demand patterns
            </h3>
            <p className="text-xs text-slate-200 leading-relaxed">
              {industryAnalysis.seasonalPatterns || "No strong seasonal pattern highlighted; track monthly orders during pilot."}
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold text-emerald-300">
              Product viability in target geography
            </h3>
            <p className="text-xs text-slate-200 leading-relaxed">
              {industryAnalysis.localDemandAssessment || report.overview.productDemandSummary}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

export function MarketFounderAndSources({ report }: MarketReportProps) {
  const { founderInsights, sources } = report;

  return (
    <div className="space-y-6">
      {/* Section 9: Founder Actionable Insights (Broke2Bankable ₹500–₹50,000 lens) */}
      <section
        id="mi-section-founder"
        className="rounded-2xl bg-[#08130E]/85 border border-[#194230] overflow-hidden"
      >
        <div className="px-5 sm:px-6 py-5 border-b border-[#143325] flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-extrabold text-white">
              09. Founder Action Plan (₹500–₹50,000 Lean Playbook)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {founderInsights.capitalTierNote}
            </p>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-5 text-xs">
            <div className="space-y-1">
              <p className="font-semibold text-[#FCD34D]">Best customer segment</p>
              <p className="text-slate-200 leading-relaxed">
                {founderInsights.bestCustomerSegment}
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-semibold text-[#4ADE80]">Recommended starting geography</p>
              <p className="text-slate-200 leading-relaxed">
                {founderInsights.recommendedGeography}
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-semibold text-emerald-300">Entry-level positioning</p>
              <p className="text-slate-200 leading-relaxed">
                {founderInsights.entryPositioning}
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-semibold text-[#FCD34D]">Affordable pricing strategy</p>
              <p className="text-slate-200 leading-relaxed">
                {founderInsights.affordablePricingStrategy}
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-semibold text-[#4ADE80]">Differentiation angle</p>
              <p className="text-slate-200 leading-relaxed">
                {founderInsights.differentiationStrategy}
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-semibold text-emerald-300">Low-budget validation strategy</p>
              <p className="text-slate-200 leading-relaxed">
                {founderInsights.lowBudgetValidationStrategy}
              </p>
            </div>
          </div>

          {/* 3 Practical Demand Tests */}
          {founderInsights.practicalDemandTests.length > 0 && (
            <div className="pt-5 border-t border-[#143325] space-y-3">
              <h3 className="font-display text-sm font-bold text-white">
                Three Practical Low-Budget Demand Tests
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {founderInsights.practicalDemandTests.map((test, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-[#050C09] border border-[#143325] p-4 space-y-2 text-xs"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-[#FBBF24]">
                        Test 0{idx + 1}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                        {test.budgetRange} · {test.timeframe}
                      </span>
                    </div>
                    <p className="font-display text-sm font-bold text-white">
                      {test.title}
                    </p>
                    <p className="text-slate-300 leading-relaxed">{test.steps}</p>
                    <p className="pt-2 border-t border-[#122C20] text-emerald-300">
                      <strong>Success signal:</strong> {test.successSignal}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Key Risks */}
          {founderInsights.keyRisks.length > 0 && (
            <div className="pt-5 border-t border-[#143325]">
              <BulletList
                title="Key risks to watch before scaling"
                items={founderInsights.keyRisks}
                tone="warning"
              />
            </div>
          )}
        </div>
      </section>

      {/* Section 10: Research Sources */}
      <section
        id="mi-section-sources"
        className="rounded-2xl bg-[#08130E]/85 border border-[#194230] overflow-hidden"
      >
        <div className="px-5 sm:px-6 py-5 border-b border-[#143325] flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-extrabold text-white">
              10. Research Sources &amp; Verification
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Generated {formatReportDate(report.generatedAt)} ·{" "}
              {sources.filter((s) => s.verifiedViaSearch).length} search-grounded links
            </p>
          </div>
          <span className="text-[11px] text-slate-400">
            Click any source to verify directly
          </span>
        </div>

        {sources.length === 0 ? (
          <div className="p-6 text-xs text-slate-400">
            No clickable web source URLs were returned for this query. Cross-check figures against official portals such as MSME (msme.gov.in), DPIIT (dpiit.gov.in), RBI (rbi.org.in), and Invest India (investindia.gov.in).
          </div>
        ) : (
          <div className="divide-y divide-[#122C20]">
            {sources.map((src, idx) => {
              const safeHref = getSafeExternalUrl(src.url);
              if (!safeHref) return null;
              return (
                <div
                  key={`${safeHref}-${idx}`}
                  className="px-5 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[#0C1F17]/40 transition-colors"
                >
                  <div className="min-w-0 space-y-0.5">
                    <a
                      href={safeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#4ADE80] hover:text-white hover:underline break-words"
                    >
                      <span>{src.title}</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-400">
                      <span>{src.publisher}</span>
                      <span aria-hidden="true">·</span>
                      <span>{SOURCE_CATEGORY_LABEL[src.category] || "Web source"}</span>
                      <span aria-hidden="true">·</span>
                      <span>Published: {src.publicationDate}</span>
                    </div>
                  </div>
                  {src.verifiedViaSearch && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-300 shrink-0 whitespace-nowrap">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Search grounded
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

/**
 * Clean React-only print layout activated only during window.print()
 * when downloading the Market Intelligence PDF report.
 */
export function PrintableMarketReport({ report }: MarketReportProps) {
  const geo = [report.input.city, report.input.state, report.input.country]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="print-market-report hidden text-slate-900 bg-white p-8 space-y-6 text-xs leading-relaxed">
      <div className="border-b-2 border-slate-900 pb-4">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
          Broke2Bankable — Market Intelligence Report
        </p>
        <h1 className="text-2xl font-bold text-slate-950 mt-1">
          {report.overview.headline}
        </h1>
        <p className="text-slate-600 mt-1">
          Industry: {report.input.industry}
          {report.input.productName ? ` · Product: ${report.input.productName}` : ""}
          {` · Geography: ${geo} · Generated: ${formatReportDate(report.generatedAt)}`}
        </p>
      </div>

      <section className="space-y-1.5">
        <h2 className="text-sm font-bold text-slate-900">1. Executive Summary</h2>
        <p>{report.overview.executiveSummary}</p>
        <p>
          <strong>Current Size ({report.overview.currentMarketYear}):</strong>{" "}
          {report.overview.currentMarketSizeInr} ({report.overview.currentMarketSizeUsd}) —{" "}
          {report.overview.currentMarketStatus}.{" "}
          <strong>Demand Verdict:</strong> {report.overview.productDemandVerdict}.{" "}
          <strong>Opportunity Score:</strong> {report.opportunityScore.overallScore}/100 ({report.opportunityScore.overallLabel}).
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-bold text-slate-900">2. TAM / SAM / SOM &amp; Local Market</h2>
        <table className="w-full border-collapse border border-slate-300 text-[11px]">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-300 p-2 text-left">Metric</th>
              <th className="border border-slate-300 p-2 text-left">INR</th>
              <th className="border border-slate-300 p-2 text-left">USD</th>
              <th className="border border-slate-300 p-2 text-left">Status</th>
              <th className="border border-slate-300 p-2 text-left">Methodology</th>
            </tr>
          </thead>
          <tbody>
            {[
              report.marketSizing.tam,
              report.marketSizing.sam,
              report.marketSizing.som,
              report.marketSizing.localMarket,
            ].map((m) => (
              <tr key={m.label}>
                <td className="border border-slate-300 p-2 font-bold">{m.label}</td>
                <td className="border border-slate-300 p-2">{m.inrDisplay}</td>
                <td className="border border-slate-300 p-2">{m.usdDisplay}</td>
                <td className="border border-slate-300 p-2 capitalize">{m.dataStatus}</td>
                <td className="border border-slate-300 p-2">{m.methodology}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-bold text-slate-900">3. YoY Growth vs CAGR</h2>
        <p>
          <strong>Trend:</strong> {report.growth.trendDirection} ·{" "}
          <strong>Latest YoY ({report.growth.latestYoyPeriod}):</strong>{" "}
          {report.growth.latestYoyPct !== null ? `${report.growth.latestYoyPct}%` : "N/A"} ·{" "}
          <strong>Historical CAGR ({report.growth.historicalCagrPeriod}):</strong>{" "}
          {report.growth.historicalCagrPct !== null ? `${report.growth.historicalCagrPct}%` : "N/A"} ·{" "}
          <strong>Projected CAGR ({report.growth.forecastCagrPeriod}):</strong>{" "}
          {report.growth.forecastCagrPct !== null ? `${report.growth.forecastCagrPct}%` : "N/A"}
        </p>
        {report.growth.series.length > 0 && (
          <table className="w-full border-collapse border border-slate-300 text-[11px]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 p-1.5 text-left">Year</th>
                <th className="border border-slate-300 p-1.5 text-left">Period</th>
                <th className="border border-slate-300 p-1.5 text-right">INR (Cr)</th>
                <th className="border border-slate-300 p-1.5 text-right">USD (M)</th>
                <th className="border border-slate-300 p-1.5 text-right">YoY %</th>
                <th className="border border-slate-300 p-1.5 text-left">Status</th>
              </tr>
            </thead>
            <tbody>
              {report.growth.series.map((pt) => (
                <tr key={pt.year}>
                  <td className="border border-slate-300 p-1.5">{pt.year}</td>
                  <td className="border border-slate-300 p-1.5 capitalize">{pt.kind}</td>
                  <td className="border border-slate-300 p-1.5 text-right">{pt.valueInrCrore ?? "N/A"}</td>
                  <td className="border border-slate-300 p-1.5 text-right">{pt.valueUsdMillion ?? "N/A"}</td>
                  <td className="border border-slate-300 p-1.5 text-right">{pt.yoyGrowthPct !== null ? `${pt.yoyGrowthPct}%` : "N/A"}</td>
                  <td className="border border-slate-300 p-1.5 capitalize">{pt.dataStatus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="space-y-1.5">
        <h2 className="text-sm font-bold text-slate-900">4. Competitors</h2>
        {report.competitors.entries.map((c) => (
          <div key={c.name} className="border-b border-slate-200 pb-1.5">
            <strong>{c.name}</strong> — {c.offering} | Pricing: {c.pricingModel} | Gap: {c.startupGap}
          </div>
        ))}
      </section>

      <section className="space-y-1.5">
        <h2 className="text-sm font-bold text-slate-900">5. Founder Action Plan (₹500–₹50,000)</h2>
        <p><strong>Best segment:</strong> {report.founderInsights.bestCustomerSegment}</p>
        <p><strong>Geography:</strong> {report.founderInsights.recommendedGeography}</p>
        <p><strong>Pricing:</strong> {report.founderInsights.affordablePricingStrategy}</p>
        <p><strong>Differentiation:</strong> {report.founderInsights.differentiationStrategy}</p>
        {report.founderInsights.practicalDemandTests.map((t, i) => (
          <p key={i}>
            <strong>Test {i + 1}: {t.title}</strong> ({t.budgetRange}, {t.timeframe}) — {t.steps}
          </p>
        ))}
      </section>

      <section className="space-y-1">
        <h2 className="text-sm font-bold text-slate-900">6. Sources &amp; Disclaimers</h2>
        <p className="text-slate-600">{report.opportunityScore.disclaimer}</p>
        {report.sources.map((s, i) => (
          <p key={i} className="text-[10px]">
            {s.title} — {s.publisher} ({s.publicationDate}): {s.url}
          </p>
        ))}
      </section>
    </div>
  );
}
