import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  FileDown,
  Globe,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import type { FounderProfile } from "../types/b2b";
import type {
  MarketAnalysisInput,
  MarketAnalysisReport,
} from "../types/market";
import { CompetitorAnalysis } from "./market/CompetitorAnalysis";
import { MarketGrowthChart } from "./market/MarketGrowthChart";
import { MarketInputForm } from "./market/MarketInputForm";
import { MarketOpportunityScore } from "./market/MarketOpportunityScore";
import { MarketOverview } from "./market/MarketOverview";
import {
  MarketFounderAndSources,
  MarketIndustryAndDemand,
  PrintableMarketReport,
} from "./market/MarketReport";
import { formatReportDate } from "./market/marketUi";

const MARKET_STORAGE_KEY = "b2b_market_reports_v1";
const MAX_SAVED_REPORTS = 12;

interface MarketIntelligenceViewProps {
  profile: FounderProfile;
  onNavigateGrants?: () => void;
}

function loadSavedReports(): MarketAnalysisReport[] {
  try {
    const raw = window.localStorage.getItem(MARKET_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (r): r is MarketAnalysisReport =>
          Boolean(r && typeof r === "object" && r.id && r.overview && r.marketSizing && r.growth)
      )
      .slice(0, MAX_SAVED_REPORTS);
  } catch {
    return [];
  }
}

const SECTION_LINKS = [
  { id: "mi-section-overview", label: "1. Overview" },
  { id: "mi-section-sizing", label: "2. TAM / SAM / SOM" },
  { id: "mi-section-growth", label: "3. YoY vs CAGR" },
  { id: "mi-section-projections", label: "4. Projections" },
  { id: "mi-section-industry", label: "5. Industry Trends" },
  { id: "mi-section-competitors", label: "6. Competitors" },
  { id: "mi-section-demand", label: "7. Customer Demand" },
  { id: "mi-section-score", label: "8. Opportunity Score" },
  { id: "mi-section-founder", label: "9. Founder Plan" },
  { id: "mi-section-sources", label: "10. Sources" },
];

export function MarketIntelligenceView({
  profile,
  onNavigateGrants,
}: MarketIntelligenceViewProps) {
  const [reports, setReports] = useState<MarketAnalysisReport[]>(loadSavedReports);
  const [activeId, setActiveId] = useState<string | null>(() => {
    const loaded = loadSavedReports();
    return loaded[0]?.id ?? null;
  });
  const [showForm, setShowForm] = useState<boolean>(
    () => loadSavedReports().length === 0
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastInput, setLastInput] = useState<MarketAnalysisInput | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(MARKET_STORAGE_KEY, JSON.stringify(reports));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [reports]);

  const activeReport = reports.find((r) => r.id === activeId) ?? null;

  const handleAnalyze = async (input: MarketAnalysisInput) => {
    setLastInput(input);
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/market/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.report) {
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : "Live market research could not be completed. Please try again."
        );
      }
      const nextReport = data.report as MarketAnalysisReport;
      setReports((prev) =>
        [nextReport, ...prev.filter((r) => r.id !== nextReport.id)].slice(
          0,
          MAX_SAVED_REPORTS
        )
      );
      setActiveId(nextReport.id);
      setShowForm(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to reach the market research service right now."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteReport = (id: string) => {
    setReports((prev) => {
      const next = prev.filter((r) => r.id !== id);
      if (activeId === id) {
        setActiveId(next[0]?.id ?? null);
        if (next.length === 0) setShowForm(true);
      }
      return next;
    });
  };

  const handleDownloadPdf = () => {
    window.print();
  };

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <>
      <div className="space-y-6 animate-enter no-print">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-extrabold text-[#4ADE80] emerald-text-glow tracking-tight">
              Market Intelligence
            </h1>
            <p className="text-sm text-slate-300 mt-1 max-w-2xl">
              Research real market size (TAM/SAM/SOM), YoY growth vs CAGR, competitors, Indian regulations, and a lean ₹500–₹50,000 validation plan backed by live web sources.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {activeReport && !showForm && (
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#0C1F17] text-[#4ADE80] border border-[#1D4F39] hover:border-[#00E676] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5" />
                Download PDF Report
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setShowForm((v) => !v);
                setError(null);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold emerald-shine-btn transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              {showForm && activeReport ? "Back to Report" : "New Analysis"}
            </button>
          </div>
        </div>

        {/* Saved Local Reports Strip */}
        {reports.length > 0 && (
          <section
            aria-label="Saved market analyses"
            className="rounded-xl bg-[#08130E]/80 border border-[#194230] px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3"
          >
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 shrink-0 whitespace-nowrap">
              <Clock className="w-3.5 h-3.5 text-[#4ADE80]" />
              Saved reports ({reports.length})
            </span>
            <div className="flex items-center gap-2 overflow-x-auto flex-1 pb-0.5">
              {reports.map((r) => {
                const isSelected = activeId === r.id && !showForm;
                const title = r.input.productName || r.input.industry;
                return (
                  <div
                    key={r.id}
                    className={`inline-flex items-center rounded-lg border text-xs shrink-0 transition-colors ${
                      isSelected
                        ? "bg-[#113224] border-[#00E676] text-white"
                        : "bg-[#050C09] border-[#143325] text-slate-300 hover:border-[#226346] hover:text-white"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveId(r.id);
                        setShowForm(false);
                        setError(null);
                      }}
                      className="px-3 py-1.5 text-left cursor-pointer whitespace-nowrap"
                    >
                      <span className="font-semibold">{title}</span>
                      <span className="text-slate-400 ml-1.5">
                        · {r.input.city || r.input.state || r.input.country}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteReport(r.id)}
                      aria-label={`Delete report for ${title}`}
                      className="pr-2.5 pl-1 py-1.5 text-slate-500 hover:text-red-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Error Banner */}
        {error && (
          <div
            role="alert"
            className="rounded-xl bg-red-950/60 border border-red-500/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-red-100"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-red-300 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Live market data unavailable</p>
                <p className="mt-0.5 text-red-200">{error}</p>
                <p className="mt-1 text-red-300/80">
                  We do not generate fabricated market sizes or competitor figures when live research fails.
                </p>
              </div>
            </div>
            {lastInput && (
              <button
                type="button"
                disabled={loading}
                onClick={() => handleAnalyze(lastInput)}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-red-500/20 hover:bg-red-500/30 border border-red-400/50 text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                Retry analysis
              </button>
            )}
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <section
            aria-live="polite"
            className="rounded-2xl bg-[#08130E]/85 border border-[#194230] p-8 sm:p-10 space-y-5"
          >
            <div className="flex items-center gap-3">
              <RefreshCw className="w-5 h-5 text-[#00E676] animate-spin shrink-0" />
              <div>
                <h2 className="font-display text-lg font-extrabold text-white">
                  Running live market research…
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Checking official Indian portals (MSME, DPIIT, RBI, Invest India), industry reports, and competitors via Google Search grounding. This typically takes 20–45 seconds.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              {["Sizing TAM, SAM, SOM & local market", "Comparing YoY growth & CAGR series", "Mapping competitors & ₹500–₹50,000 tests"].map(
                (step) => (
                  <div
                    key={step}
                    className="rounded-xl bg-[#050C09] border border-[#143325] p-4 space-y-2.5"
                  >
                    <p className="text-xs font-medium text-slate-300">{step}</p>
                    <div className="h-2.5 w-3/4 rounded bg-[#0E291E] animate-pulse" />
                    <div className="h-2.5 w-1/2 rounded bg-[#0E291E]/70 animate-pulse" />
                  </div>
                )
              )}
            </div>
          </section>
        )}

        {/* Input Form (shown on first visit or when user clicks New Analysis) */}
        {!loading && (showForm || !activeReport) && (
          <div className="space-y-6">
            <MarketInputForm
              profile={profile}
              loading={loading}
              initialInput={lastInput}
              onAnalyze={handleAnalyze}
            />

            {reports.length === 0 && (
              <section className="rounded-2xl bg-[#08130E]/60 border border-[#143325] p-6 grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
                <div>
                  <div className="inline-flex items-center gap-1.5 font-semibold text-[#4ADE80] mb-1">
                    <Globe className="w-3.5 h-3.5" />
                    Source-backed research
                  </div>
                  <p className="text-slate-400 leading-relaxed">
                    Every report cites clickable web sources and clearly labels figures as Verified, Estimate, Projected, or Unavailable.
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-[#FCD34D] mb-1">
                    YoY growth kept separate from CAGR
                  </p>
                  <p className="text-slate-400 leading-relaxed">
                    Interactive SVG charts track up to 5 historical years and 3–5 projected years without conflating single-year swings and annualized rates.
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-emerald-300 mb-1">
                    Built for ₹500–₹50,000 founders
                  </p>
                  <p className="text-slate-400 leading-relaxed">
                    Translates industry trends into three practical low-budget tests you can run before buying inventory or software.
                  </p>
                </div>
              </section>
            )}
          </div>
        )}

        {/* Active Report Dashboard (All 10 Structured Sections) */}
        {!loading && !showForm && activeReport && (
          <div className="space-y-7">
            {/* Section Jump Strip */}
            <nav
              aria-label="Report sections"
              className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-[#143325]"
            >
              {SECTION_LINKS.map((link) => (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => scrollToSection(link.id)}
                  className="px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-300 hover:text-white hover:bg-[#0C1F17] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {link.label}
                </button>
              ))}
            </nav>

            {/* 1. Overview & 2. TAM/SAM/SOM */}
            <MarketOverview report={activeReport} />

            {/* 3. YoY vs CAGR & 4. Historical vs Projected Charts */}
            <MarketGrowthChart report={activeReport} />

            {/* 5. Industry Trends & 7. Customer Demand */}
            <MarketIndustryAndDemand report={activeReport} />

            {/* 6. Competitor Intelligence */}
            <CompetitorAnalysis report={activeReport} />

            {/* 8. Market Opportunity Score */}
            <MarketOpportunityScore report={activeReport} />

            {/* 9. Founder Actionable Insights & 10. Research Sources */}
            <MarketFounderAndSources report={activeReport} />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-[#143325] text-xs text-slate-400">
              <span>
                Report saved locally · Generated {formatReportDate(activeReport.generatedAt)}
              </span>
              <div className="flex flex-wrap items-center gap-4 self-start sm:self-auto">
                {onNavigateGrants && (
                  <button
                    type="button"
                    onClick={onNavigateGrants}
                    className="inline-flex items-center gap-1.5 text-[#ECFDF5] hover:text-[#4ADE80] font-semibold cursor-pointer transition-colors"
                  >
                    Find best grant scheme
                    <ArrowRight className="w-3.5 h-3.5 text-[#00E676]" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="inline-flex items-center gap-1.5 text-[#4ADE80] hover:text-white font-semibold cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  Save / Print as PDF Report
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Print-only PDF view */}
      {activeReport && <PrintableMarketReport report={activeReport} />}
    </>
  );
}
