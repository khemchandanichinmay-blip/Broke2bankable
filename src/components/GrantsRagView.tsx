import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  ExternalLink,
  FileText,
  MessageSquare,
  RefreshCw,
  Search,
} from "lucide-react";
import { GstProfileFlags, SupplyType } from "../lib/gst";
import {
  evalGrantCriterion,
  rankGrantSchemes,
} from "../lib/grantRanking";
import { RAG_CHUNKS } from "../lib/ragData";
import {
  FounderProfile,
  GrantQaTurn,
  GrantScheme,
  LangCode,
} from "../types/b2b";
import { GstEligibilityChecker } from "./GstEligibilityChecker";

const APPLY_PROGRESS_KEY = "b2b_grant_apply_steps_v1";

function loadCheckedSteps(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(APPLY_PROGRESS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed
      : {};
  } catch {
    return {};
  }
}

interface GrantsRagViewProps {
  profile: FounderProfile;
  lang: LangCode;
  paidOrders: number;
  repeatOrders: number;
  x402Buys: number;
  activeScheme: GrantScheme["id"];
  onSelectScheme: (id: GrantScheme["id"]) => void;
  onToggleUdyam: () => void;
  onUpdateGstProfile: (patch: {
    stateName?: string;
    gstCategory?: SupplyType;
    gstProfile?: GstProfileFlags;
  }) => void;
}

export function GrantsRagView({
  profile,
  lang,
  paidOrders,
  repeatOrders,
  x402Buys,
  activeScheme,
  onSelectScheme,
  onToggleUdyam,
  onUpdateGstProfile,
}: GrantsRagViewProps) {
  const [query, setQuery] = useState("");
  const [qaResult, setQaResult] = useState<GrantQaTurn | null>(null);
  const [simulating, setSimulating] = useState(false);
  const [simError, setSimError] = useState<string | null>(null);
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>(
    loadCheckedSteps
  );
  const [openTool, setOpenTool] = useState<
    "qa" | "gst" | "vault" | null
  >(null);

  const hasAutoSelectedRef = useRef(false);

  const ranked = useMemo(
    () =>
      rankGrantSchemes({
        profile,
        paidOrders,
        repeatOrders,
        x402Buys,
      }),
    [profile, paidOrders, repeatOrders, x402Buys]
  );

  const bestMatch = ranked[0];

  // Auto-select the #1 best scheme for this user on entry
  useEffect(() => {
    if (!hasAutoSelectedRef.current && bestMatch) {
      hasAutoSelectedRef.current = true;
      if (activeScheme !== bestMatch.scheme.id) {
        onSelectScheme(bestMatch.scheme.id);
      }
    }
  }, [activeScheme, bestMatch, onSelectScheme]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        APPLY_PROGRESS_KEY,
        JSON.stringify(checkedSteps)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [checkedSteps]);

  const selectedRanked =
    ranked.find((r) => r.scheme.id === activeScheme) || bestMatch;
  const selectedSchemeObj = selectedRanked.scheme;
  const selectedGuide = selectedRanked.guide;
  const isViewingBest = selectedSchemeObj.id === bestMatch.scheme.id;

  const toggleApplyStep = (stepId: string) => {
    const key = `${selectedSchemeObj.id}:${stepId}`;
    setCheckedSteps((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const completedApplySteps = selectedGuide.applySteps.filter(
    (s) => checkedSteps[`${selectedSchemeObj.id}:${s.id}`]
  ).length;

  const handleSimulateQa = async () => {
    setSimulating(true);
    setSimError(null);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 45_000);
    try {
      const res = await fetch("/api/grants/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          schemeId: selectedSchemeObj.id,
          schemeName: selectedSchemeObj.name,
          lang,
          profile: {
            ideaTitle: profile.ideaTitle,
            city: profile.city,
            capital: profile.capital,
            unitEconomics: profile.unitEconomics,
          },
          stats: {
            paidOrders,
            repeatOrders,
            x402Buys,
            udyamRegistered: profile.udyamRegistered,
          },
          citations: [
            selectedSchemeObj.citationId,
            "[RAG:UDYAM-FREE]",
            "[RAG:UNIT-ECON]",
            "[RAG:PMF-40]",
          ],
        }),
      });
      let data: Partial<GrantQaTurn> & { error?: string } = {};
      try {
        data = await res.json();
      } catch {
        throw new Error("Received an invalid response from the simulator.");
      }
      if (!res.ok || !data.question || !data.modelAnswer) {
        throw new Error(data.error || "Unable to run simulator.");
      }
      setQaResult({
        schemeId: selectedSchemeObj.id,
        question: data.question,
        focusArea: data.focusArea || "Readiness",
        modelAnswer: data.modelAnswer,
        citations: Array.isArray(data.citations) ? data.citations : [],
        followUpTip: data.followUpTip || "Keep verified UPI receipts ready.",
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setSimError("Grant simulator timed out. Please try again.");
      } else {
        setSimError(err instanceof Error ? err.message : "Simulator failed.");
      }
    } finally {
      window.clearTimeout(timeoutId);
      setSimulating(false);
    }
  };

  const filteredChunks = RAG_CHUNKS.filter((ch) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      ch.id.toLowerCase().includes(q) ||
      ch.title.toLowerCase().includes(q) ||
      ch.summary.toLowerCase().includes(q) ||
      ch.category.toLowerCase().includes(q)
    );
  });

  const scrollToApply = () => {
    document
      .getElementById("grant-apply-steps")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="space-y-6 animate-enter">
      {/* Simple Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-[#4ADE80] emerald-text-glow tracking-tight">
            Best Grants &amp; How to Apply
          </h1>
          <p className="text-sm text-slate-300 mt-1">
            Schemes ranked in order for your business — start with #1 and follow the simple checklist.
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleUdyam}
          className={`px-4 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap ${
            profile.udyamRegistered
              ? "bg-emerald-950/60 text-emerald-200 border-emerald-500/50"
              : "bg-[#0A1B14] text-slate-100 border-[#1B4B36] hover:border-[#00E676]"
          }`}
        >
          {profile.udyamRegistered
            ? "Udyam Registered"
            : "Mark Udyam Registered"}
        </button>
      </div>

      {/* #1 Best Match Spotlight */}
      <section className="rounded-2xl bg-gradient-to-br from-[#0B241A] via-[#081711] to-[#050C09] emerald-glow-card p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#00E676] font-semibold">
            <span>#1 Recommended for you</span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span className="text-slate-200">{bestMatch.guide.fundingType}</span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span className="font-mono text-slate-200 tabular-nums">
              {bestMatch.guide.timeline}
            </span>
          </div>

          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            {bestMatch.scheme.name}{" "}
            <span className="text-[#FBBF24] font-mono text-lg sm:text-xl font-bold ml-1">
              ({bestMatch.scheme.maxAmount})
            </span>
          </h2>

          <p className="text-sm text-slate-200 leading-relaxed">
            {bestMatch.reason}
          </p>

          <p className="text-xs text-slate-400 font-mono tabular-nums">
            Fit score: {bestMatch.fitScore}/100 · Readiness: {bestMatch.readinessPct}% ({bestMatch.criteriaDone}/{bestMatch.criteriaTotal} ready)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              onSelectScheme(bestMatch.scheme.id);
              scrollToApply();
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold emerald-shine-btn transition-all cursor-pointer whitespace-nowrap"
          >
            See Apply Steps
            <ArrowRight className="w-4 h-4" />
          </button>
          <a
            href={bestMatch.guide.officialPortalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold bg-white/10 text-white hover:bg-white/20 border border-white/15 transition-colors whitespace-nowrap"
          >
            Official Portal
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </section>

      {/* Ranked Sequence Strip (#1 → #2 → #3 → #4) */}
      <section aria-label="Schemes ranked for you" className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-display text-base font-extrabold text-white">
            Recommended Sequence (Best → Next Stage)
          </h2>
          {!isViewingBest && (
            <button
              type="button"
              onClick={() => onSelectScheme(bestMatch.scheme.id)}
              className="text-xs font-semibold text-[#FBBF24] hover:text-[#FCD34D] cursor-pointer whitespace-nowrap"
            >
              Back to #1 {bestMatch.scheme.name}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {ranked.map((item) => {
            const active = item.scheme.id === selectedSchemeObj.id;
            const isTop = item.rank === 1;
            return (
              <button
                key={item.scheme.id}
                type="button"
                onClick={() => onSelectScheme(item.scheme.id)}
                className={`text-left p-5 rounded-2xl border transition-colors cursor-pointer flex flex-col justify-between gap-4 ${
                  active
                    ? "bg-[#0E291E] text-white border-[#00E676]"
                    : "bg-[#08130E]/85 text-slate-100 border-[#194230] hover:border-[#00E676]/60"
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span
                      className={`font-mono font-bold tabular-nums ${
                        isTop ? "text-[#FBBF24]" : "text-[#4ADE80]"
                      }`}
                    >
                      #{item.rank} {isTop ? "Best match" : "Option"}
                    </span>
                    <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                      Fit {item.fitScore}%
                    </span>
                  </div>

                  <h3 className="font-display text-base font-extrabold text-white">
                    {item.scheme.name}
                  </h3>
                  <p className="text-xs font-mono text-[#FCD34D]">
                    {item.scheme.maxAmount}
                  </p>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {item.guide.bestFor}
                  </p>
                </div>

                <div>
                  <div className="flex justify-between text-[11px] font-mono text-slate-400 tabular-nums mb-1">
                    <span>Ready</span>
                    <span>
                      {item.criteriaDone}/{item.criteriaTotal} ({item.readinessPct}%)
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#050C09] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        active ? "bg-[#F59E0B]" : isTop ? "bg-emerald-400" : "bg-[#00E676]"
                      }`}
                      style={{ width: `${item.readinessPct}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Simple View: Checklist (left) + Step-by-Step Apply Guide (right) */}
      <div
        id="grant-apply-steps"
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        {/* Readiness Checklist */}
        <section className="lg:col-span-5 rounded-2xl bg-[#08130E]/85 border border-[#194230] p-5 sm:p-6 space-y-4">
          <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-[#143325]">
            <div>
              <p className="text-[11px] font-mono text-[#FBBF24]">
                #{selectedRanked.rank} in your sequence · {selectedRanked.guide.timeline}
              </p>
              <h2 className="font-display text-lg font-extrabold text-white mt-0.5">
                {selectedSchemeObj.name} — Are You Ready?
              </h2>
            </div>
            <span className="font-mono text-xs text-[#4ADE80] tabular-nums shrink-0">
              {selectedRanked.readinessPct}%
            </span>
          </div>

          <ul className="divide-y divide-[#122C20]">
            {selectedSchemeObj.criteria.map((c) => {
              const res = evalGrantCriterion(
                c,
                profile,
                paidOrders,
                repeatOrders,
                x402Buys
              );
              return (
                <li key={c.id} className="py-3 flex items-start gap-3 text-xs">
                  {res.done ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p
                      className={`font-medium ${
                        res.done ? "text-emerald-200" : "text-white"
                      }`}
                    >
                      {c.label}
                    </p>
                    {!res.done && (
                      <p className="text-[#FCD34D] mt-0.5">{res.missing}</p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Simple Documents Needed */}
          <div className="pt-4 border-t border-[#143325] space-y-2">
            <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
              <FileText className="w-3.5 h-3.5 text-[#4ADE80]" />
              Documents to keep ready
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-300 list-disc list-inside leading-relaxed">
              {selectedGuide.documents.map((doc, idx) => (
                <li key={idx}>{doc}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* Step-by-Step How to Apply */}
        <section className="lg:col-span-7 rounded-2xl bg-[#08130E]/85 border border-[#194230] p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#143325]">
            <div>
              <h2 className="font-display text-lg font-extrabold text-white">
                How to Apply for {selectedSchemeObj.name}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Tick each step as you finish it — progress is saved automatically.
              </p>
            </div>
            <span className="font-mono text-xs text-[#FBBF24] tabular-nums shrink-0 whitespace-nowrap">
              {completedApplySteps}/{selectedGuide.applySteps.length} steps done
            </span>
          </div>

          <ol className="divide-y divide-[#122C20]">
            {selectedGuide.applySteps.map((step, idx) => {
              const isDone = Boolean(
                checkedSteps[`${selectedSchemeObj.id}:${step.id}`]
              );
              return (
                <li key={step.id} className="py-3.5 first:pt-1 last:pb-1">
                  <button
                    type="button"
                    onClick={() => toggleApplyStep(step.id)}
                    className="w-full text-left flex items-start gap-3.5 group cursor-pointer"
                  >
                    <span
                      className={`w-6 h-6 rounded-full font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                        isDone
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/50"
                          : "bg-[#050C09] text-[#4ADE80] border border-[#1F5940] group-hover:border-[#00E676]"
                      }`}
                    >
                      {isDone ? "✓" : idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-semibold transition-colors ${
                          isDone
                            ? "text-emerald-200 line-through decoration-emerald-400/50"
                            : "text-white group-hover:text-[#4ADE80]"
                        }`}
                      >
                        {step.title}
                      </p>
                      <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                        {step.detail}
                      </p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="pt-4 border-t border-[#143325] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-slate-400">
              Official portal:{" "}
              <span className="text-slate-200 font-medium">
                {selectedGuide.officialPortalName}
              </span>
            </div>
            <a
              href={selectedGuide.officialPortalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-xs font-bold emerald-shine-btn transition-all whitespace-nowrap shrink-0"
            >
              Open Official Portal
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </section>
      </div>

      {/* Extra Tools (Cleanly collapsed so the main view stays simple) */}
      <section className="rounded-2xl bg-[#08130E]/85 border border-[#194230] divide-y divide-[#143325]">
        {/* Toggle Bar */}
        <div className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-sm font-bold text-white">
              Extra Tools (Optional)
            </h2>
            <p className="text-xs text-slate-400">
              Practice mock judge questions, check GST rules, or browse official scheme citations.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "qa", label: "Mock Q&A Practice" },
                { id: "gst", label: "GST Check" },
                { id: "vault", label: `Policy Vault (${RAG_CHUNKS.length})` },
              ] as const
            ).map((btn) => {
              const active = openTool === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setOpenTool(active ? null : btn.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? "bg-[#113224] text-white border-[#00E676]"
                      : "bg-[#050C09] text-slate-300 border-[#194230] hover:text-white hover:border-[#00E676]/60"
                  }`}
                >
                  <span>{btn.label}</span>
                  {active ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Mock Q&A Simulator */}
        {openTool === "qa" && (
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-extrabold text-[#4ADE80] flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-[#F59E0B]" />
                  {selectedSchemeObj.name} — Judge / Banker Q&amp;A Simulator
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Practice one realistic question using your live margins and orders ({lang.toUpperCase()}).
                </p>
              </div>
              <button
                type="button"
                disabled={simulating}
                onClick={handleSimulateQa}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold emerald-shine-btn disabled:opacity-50 cursor-pointer whitespace-nowrap transition-all"
              >
                {simulating && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                Ask Mock Question
              </button>
            </div>

            {simError && (
              <div className="rounded-lg p-3 bg-red-950/60 border border-red-500/40 text-xs text-red-200">
                {simError}
              </div>
            )}

            {!qaResult && !simulating && !simError && (
              <div className="p-5 rounded-xl bg-[#050C09] border border-dashed border-[#1F5940] text-center text-xs text-slate-400">
                Tap <strong>Ask Mock Question</strong> to practice answering a {selectedSchemeObj.name} reviewer.
              </div>
            )}

            {qaResult && (
              <div className="space-y-3 rounded-xl bg-[#050C09] border border-[#194230] p-5 text-sm">
                <div>
                  <p className="text-[11px] font-mono text-[#FBBF24]">
                    Reviewer asks · {qaResult.focusArea}
                  </p>
                  <p className="font-display text-base font-extrabold text-white mt-1">
                    “{qaResult.question}”
                  </p>
                </div>
                <div className="pt-3 border-t border-[#143325]">
                  <p className="text-xs font-semibold text-[#4ADE80] mb-1">
                    Suggested Answer
                  </p>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    {qaResult.modelAnswer}
                  </p>
                </div>
                <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span className="font-mono text-[#4ADE80]">
                    {qaResult.citations.join(" · ")}
                  </span>
                  <span>Tip: {qaResult.followUpTip}</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* GST Eligibility Checker */}
        {openTool === "gst" && (
          <div className="p-5 sm:p-6">
            <GstEligibilityChecker
              profile={profile}
              onUpdateGstProfile={onUpdateGstProfile}
            />
          </div>
        )}

        {/* Citation Vault */}
        {openTool === "vault" && (
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="font-display text-base font-extrabold text-[#4ADE80]">
                Official MSME Policy Vault ({RAG_CHUNKS.length})
              </h3>
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search GST, Mudra, FSSAI, ONDC…"
                  className="w-full pl-9 pr-3 py-2 rounded-lg text-xs bg-[#050C09] border border-[#1D4F39] text-white focus:outline-none focus:border-[#00E676]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredChunks.map((ch) => (
                <div
                  key={ch.id}
                  className="p-4 rounded-xl bg-[#050C09] border border-[#143325] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span className="text-[#4ADE80] font-semibold">{ch.id}</span>
                    <span className="text-slate-400">{ch.category}</span>
                  </div>
                  <h4 className="text-sm font-semibold text-white">{ch.title}</h4>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {ch.summary}
                  </p>
                  <p className="text-[11px] text-slate-500">{ch.source}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
