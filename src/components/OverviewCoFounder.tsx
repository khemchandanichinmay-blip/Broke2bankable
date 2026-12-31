import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Mic,
  MicOff,
  RefreshCw,
  Send,
} from "lucide-react";
import { LANG_PACKS } from "../lib/i18n";
import { computeJevUnitStats } from "../lib/pipeline";
import { AiBotAvatar } from "./AiBotAvatar";
import {
  AppMode,
  AppTab,
  ChatMessage,
  FounderProfile,
  LangCode,
  LangSetting,
  PipelineTrace,
} from "../types/b2b";

interface OverviewCoFounderProps {
  profile: FounderProfile;
  langSetting: LangSetting;
  effectiveLang: LangCode;
  messages: ChatMessage[];
  loading: boolean;
  error: string | null;
  streakDays: number;
  x402Count: number;
  paidOrders: number;
  repeatOrders: number;
  totalRevenue: number;
  sprintDone: number;
  sprintTotal: number;
  appMode: AppMode;
  hasOnboarded: boolean;
  onSendMessage: (text: string) => void;
  onProactivePing: () => void;
  onOpenWizard: () => void;
  onSwitchToDemo: () => void;
  onNavigateTab: (tab: AppTab) => void;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

function renderRichText(text: string) {
  return text.split(/\n+/).map((para, pIdx) => {
    const tokens = para.split(/(\*\*[^*]+\*\*|\[RAG:[A-Z0-9-]+\])/g);
    return (
      <p key={pIdx} className={pIdx > 0 ? "mt-2" : ""}>
        {tokens.map((tok, i) => {
          if (tok.startsWith("**") && tok.endsWith("**")) {
            return (
              <strong key={i} className="font-semibold">
                {tok.slice(2, -2)}
              </strong>
            );
          }
          if (tok.startsWith("[RAG:") && tok.endsWith("]")) {
            return (
              <span
                key={i}
                className="font-mono text-[11px] font-medium text-[#4ADE80] bg-[#00E676]/15 px-1 py-0.5 rounded mx-0.5"
              >
                {tok}
              </span>
            );
          }
          return <span key={i}>{tok}</span>;
        })}
      </p>
    );
  });
}

export function OverviewCoFounder({
  profile,
  langSetting,
  effectiveLang,
  messages,
  loading,
  error,
  streakDays,
  x402Count,
  paidOrders,
  repeatOrders,
  totalRevenue,
  sprintDone,
  sprintTotal,
  appMode,
  hasOnboarded,
  onSendMessage,
  onProactivePing,
  onOpenWizard,
  onSwitchToDemo,
  onNavigateTab,
}: OverviewCoFounderProps) {
  const [input, setInput] = useState("");
  const [traceOpen, setTraceOpen] = useState(false);
  const [showAllSwaps, setShowAllSwaps] = useState(false);
  const [listening, setListening] = useState(false);
  const [selectedTrace, setSelectedTrace] = useState<PipelineTrace | null>(
    null
  );
  const endRef = useRef<HTMLDivElement | null>(null);

  const pack = LANG_PACKS[effectiveLang];
  const stats = computeJevUnitStats(profile);

  const latestTrace =
    selectedTrace ||
    [...messages].reverse().find((m) => m.trace)?.trace ||
    null;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, loading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    onSendMessage(input.trim());
    setInput("");
  };

  const handleVoice = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechCtor) return;
    const recog = new SpeechCtor();
    recog.lang = pack.speechLocale;
    recog.interimResults = false;
    recog.maxAlternatives = 1;
    setListening(true);
    recog.onresult = (ev) => {
      const spoken = ev.results?.[0]?.[0]?.transcript;
      if (spoken) {
        setInput(spoken);
      }
    };
    recog.onerror = () => setListening(false);
    recog.onend = () => setListening(false);
    recog.start();
  };

  const stageLabel =
    profile.currentStage === "early_sales"
      ? "Early sales"
      : profile.currentStage === "prototype"
        ? "Sample / Prototype"
        : profile.currentStage === "idea"
          ? "Just an idea"
          : null;

  const locationLabel = [profile.city, profile.stateName]
    .filter(Boolean)
    .join(", ");

  const hasBusinessDetails = hasOnboarded && Boolean(profile.ideaTitle.trim());

  // Determine the single highest-priority next step based on live founder state
  const nextStep: {
    label: string;
    detail: string;
    actionText: string;
    tone: "default" | "warning" | "danger";
    onAction: () => void;
  } = (() => {
    if (stats.isLossMaking) {
      return {
        label: "Fix negative unit margin first",
        detail: `Selling at ₹${profile.unitEconomics.sellingPrice} against ₹${profile.unitEconomics.variableCost} unit cost loses ₹${stats.lossPerUnit} on every order. Adjust pricing or costs before pitching buyers.`,
        actionText: "Fix pricing",
        tone: "danger",
        onAction: onOpenWizard,
      };
    }
    if (stats.isBreakEvenOnly) {
      return {
        label: "Build positive margin before scaling",
        detail: `Selling price matches variable cost (₹${profile.unitEconomics.sellingPrice}), leaving ₹0 profit per unit. Increase price or lower unit cost.`,
        actionText: "Fix pricing",
        tone: "warning",
        onAction: onOpenWizard,
      };
    }
    if (paidOrders === 0) {
      return {
        label: "Log your first paying customer",
        detail: profile.biggestBottleneck
          ? `Your focus: ${profile.biggestBottleneck}. Share your WhatsApp offer in Beta & PMF to record your first real paid order.`
          : "Use Beta & PMF to generate your WhatsApp beta offer and record your first real paid order.",
        actionText: "Open Beta & PMF",
        tone: "default",
        onAction: () => onNavigateTab("beta"),
      };
    }
    if (x402Count === 0) {
      return {
        label: "Validate local demand with 1 evidence check",
        detail: `Run a small micro-spend audit in ${profile.city || "your city"} to back up pricing and footfall assumptions with receipts.`,
        actionText: "Open x402 Oracle",
        tone: "default",
        onAction: () => onNavigateTab("oracle"),
      };
    }
    if (
      stats.gstStatus === "LIKELY_REQUIRED" ||
      stats.gstStatus === "VERIFY_REQUIRED"
    ) {
      return {
        label: "Review state GST registration triggers",
        detail: `Based on ${profile.stateName || "your state"} and ${profile.unitEconomics.gstCategory} supply rules, check compulsory registration provisions with official references.`,
        actionText: "Check GST rules",
        tone: "warning",
        onAction: () => onNavigateTab("grants"),
      };
    }
    if (sprintTotal > 0 && sprintDone < sprintTotal) {
      return {
        label: `Complete today's sprint (${sprintDone} of ${sprintTotal} done)`,
        detail: `Stay consistent with your ${profile.dailyHours || 2}-hour daily plan to keep momentum toward ₹${stats.profitGoal.toLocaleString("en-IN")}/mo profit.`,
        actionText: "Open Daily Sprint",
        tone: "default",
        onAction: () => onNavigateTab("sprint"),
      };
    }
    if (!profile.udyamRegistered) {
      return {
        label: "Register free Udyam MSME for grant eligibility",
        detail: "Udyam registration unlocks Mudra Shishu, PMEGP, and formal banking trails with zero government fee.",
        actionText: "View Grants",
        tone: "default",
        onAction: () => onNavigateTab("grants"),
      };
    }
    if (repeatOrders === 0) {
      return {
        label: "Convert 1 paid buyer into a repeat order",
        detail: "Repeat purchases are the strongest sign of product-market fit. Follow up with your existing paid buyers today.",
        actionText: "Open Beta & PMF",
        tone: "default",
        onAction: () => onNavigateTab("beta"),
      };
    }
    return {
      label: "Prepare your grant readiness check",
      detail: `You have ${paidOrders} paid orders (${repeatOrders} repeat) and ${x402Count} evidence receipts. Review scheme checklists and practice Q&A.`,
      actionText: "Open Grants",
      tone: "default",
      onAction: () => onNavigateTab("grants"),
    };
  })();

  const visibleSwaps = showAllSwaps
    ? profile.capExSwaps
    : profile.capExSwaps.slice(0, 3);
  const hiddenSwapCount = Math.max(0, profile.capExSwaps.length - 3);

  const progressItems: Array<{
    id: string;
    label: string;
    meta: string;
    done: boolean;
    tab?: AppTab;
  }> = [
    {
      id: "profile",
      label: "Business details saved",
      meta: profile.city || "Configured",
      done: hasBusinessDetails,
    },
    {
      id: "paid",
      label: "First paid order",
      meta: paidOrders > 0 ? `${paidOrders} paid` : "0 paid yet",
      done: paidOrders > 0,
      tab: "beta",
    },
    {
      id: "evidence",
      label: "Local evidence check",
      meta: x402Count > 0 ? `${x402Count} audits` : "Not checked",
      done: x402Count > 0,
      tab: "oracle",
    },
    {
      id: "udyam",
      label: "Udyam MSME status",
      meta: profile.udyamRegistered ? "Registered" : "Pending",
      done: profile.udyamRegistered,
      tab: "grants",
    },
    ...(sprintTotal > 0
      ? [
          {
            id: "sprint",
            label: "Today's sprint",
            meta: `${sprintDone}/${sprintTotal} done`,
            done: sprintDone === sprintTotal,
            tab: "sprint" as AppTab,
          },
        ]
      : []),
  ];

  const completedProgress = progressItems.filter((item) => item.done).length;

  return (
    <div className="space-y-7 animate-enter">
      {/* Zone 1: Calm Welcome Section */}
      <section className="rounded-2xl bg-gradient-to-br from-[#0B241A] via-[#081711] to-[#07110D] text-white border border-[#1E523B] p-6 sm:p-9">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#FCD34D]">
              {appMode === "demo"
                ? "Sample workspace · Demo Mode"
                : hasBusinessDetails
                  ? `Real-user workspace · ${streakDays}-day sprint streak`
                  : "Real-user workspace · Ready to start"}
            </p>
            <h1 className="mt-2.5 font-display text-3xl sm:text-[2.5rem] font-extrabold tracking-tight leading-[1.12] text-balance">
              Good morning! Let&apos;s build your business.
            </h1>
            <p className="mt-3 text-sm sm:text-[15px] text-slate-300 leading-relaxed max-w-xl">
              {hasBusinessDetails
                ? profile.betaHeadline ||
                  `Your workspace is tailored to ${profile.ideaTitle}. Review today's priority below or check in with Mitra anytime.`
                : "Start with your real business details — name, location, available capital, and stage. No pre-filled numbers or guesswork until you add yours."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {hasBusinessDetails ? (
              <>
                <button
                  type="button"
                  onClick={onProactivePing}
                  disabled={loading}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold emerald-shine-btn transition-all cursor-pointer disabled:opacity-50 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4ADE80]"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
                  />
                  Proactive check-in
                </button>
                <button
                  type="button"
                  onClick={onOpenWizard}
                  className="px-4 py-2.5 rounded-lg text-xs font-medium bg-white/10 text-white hover:bg-white/20 border border-white/15 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                  Edit business details
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onOpenWizard}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold emerald-shine-btn transition-all cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4ADE80]"
                >
                  Set up your business
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onSwitchToDemo}
                  className="px-4 py-2.5 rounded-lg text-xs font-medium bg-white/10 text-white hover:bg-white/20 border border-white/15 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                  Explore sample data
                </button>
              </>
            )}
          </div>
        </div>

        {/* Founder Profile Summary: Business name, Location, Capital, Stage */}
        <div className="mt-8 pt-6 border-t border-white/15 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          <div className="min-w-0">
            <p className="text-xs text-slate-400">Business name</p>
            <p
              className={`mt-1.5 font-display text-lg font-bold tracking-tight truncate ${
                hasBusinessDetails ? "text-white" : "text-slate-400 font-medium"
              }`}
              title={hasBusinessDetails ? profile.ideaTitle : undefined}
            >
              {hasBusinessDetails ? profile.ideaTitle : "Not set yet"}
            </p>
            <p className="mt-0.5 text-xs text-slate-400 truncate">
              {hasBusinessDetails
                ? profile.targetCustomer || "Add target buyer in wizard"
                : "Your product, service, or venture"}
            </p>
          </div>

          <div className="min-w-0">
            <p className="text-xs text-slate-400">Location</p>
            <p
              className={`mt-1.5 font-display text-lg font-bold tracking-tight truncate ${
                locationLabel ? "text-white" : "text-slate-400 font-medium"
              }`}
              title={locationLabel || undefined}
            >
              {locationLabel || "Not set yet"}
            </p>
            <p className="mt-0.5 text-xs text-slate-400">
              {hasBusinessDetails
                ? profile.dailyHours > 0
                  ? `${profile.dailyHours} hrs/day committed`
                  : "Used for local GST checks"
                : "City and state for GST rules"}
            </p>
          </div>

          <div className="min-w-0">
            <p className="text-xs text-slate-400">Available capital</p>
            <p
              className={`mt-1.5 font-mono text-lg font-bold tabular-nums ${
                hasBusinessDetails && profile.capital > 0
                  ? "text-white"
                  : "text-slate-400 font-medium"
              }`}
            >
              {hasBusinessDetails && profile.capital > 0
                ? `₹${profile.capital.toLocaleString("en-IN")}`
                : "Not set yet"}
            </p>
            <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
              {hasBusinessDetails && stats.totalCapExSaved > 0
                ? `₹${stats.totalCapExSaved.toLocaleString("en-IN")} saved via lean swaps`
                : "Starting cash you can invest"}
            </p>
          </div>

          <div className="min-w-0">
            <p className="text-xs text-slate-400">Business stage</p>
            <p
              className={`mt-1.5 font-display text-lg font-bold tracking-tight ${
                hasBusinessDetails && stageLabel
                  ? "text-white"
                  : "text-slate-400 font-medium"
              }`}
            >
              {hasBusinessDetails && stageLabel ? stageLabel : "Not set yet"}
            </p>
            <p className="mt-0.5 text-xs text-slate-400">
              {hasBusinessDetails
                ? stageLabel === "Early sales"
                  ? "Focus on repeat orders & margins"
                  : stageLabel === "Sample / Prototype"
                    ? "Ready to win first paying buyers"
                    : "Validate demand before spending"
                : "Idea, prototype, or early sales"}
            </p>
          </div>
        </div>
      </section>

      {!hasBusinessDetails ? (
        <section className="pt-1 border-t border-[#143325]">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-6">
            <div>
              <h2 className="font-display text-base font-bold text-white">
                01. Real unit economics
              </h2>
              <p className="mt-1.5 text-sm text-slate-400 leading-relaxed">
                Once you enter your idea, budget, and planned pricing, we calculate real unit margin, daily targets, and payback — flagging losses honestly.
              </p>
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-white">
                02. Location-aware checks
              </h2>
              <p className="mt-1.5 text-sm text-slate-400 leading-relaxed">
                Your state and supply type drive GST registration checks with official references, plus local x402 evidence audits and grant readiness.
              </p>
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-white">
                03. Clean launch tracking
              </h2>
              <p className="mt-1.5 text-sm text-slate-400 leading-relaxed">
                Your Beta &amp; PMF pipeline starts at zero customers and zero sales so every logged order reflects genuine traction.
              </p>
            </div>
          </div>
        </section>
      ) : (
        <>
          {/* Zone 2: Today's Next Step (single high-priority recommendation) */}
          <section
            aria-label="Today's next step"
            className={`rounded-xl border px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
              nextStep.tone === "danger"
                ? "bg-red-950/50 border-red-500/50 text-red-100"
                : nextStep.tone === "warning"
                  ? "bg-amber-950/40 border-[#F59E0B]/50 text-amber-100"
                  : "bg-[#08130E]/85 border-[#194230] text-slate-100"
            }`}
          >
            <div className="flex items-start gap-3 min-w-0">
              {nextStep.tone !== "default" && (
                <AlertTriangle
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    nextStep.tone === "danger"
                      ? "text-red-300"
                      : "text-[#FBBF24]"
                  }`}
                />
              )}
              <div className="min-w-0">
                <p
                  className={`text-xs font-medium ${
                    nextStep.tone === "danger"
                      ? "text-red-300"
                      : nextStep.tone === "warning"
                        ? "text-[#FCD34D]"
                        : "text-[#4ADE80]"
                  }`}
                >
                  Today&apos;s next step
                </p>
                <p className="mt-0.5 font-display text-base font-bold text-white">
                  {nextStep.label}
                </p>
                <p className="mt-0.5 text-xs sm:text-[13px] opacity-90 leading-relaxed max-w-2xl">
                  {nextStep.detail}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={nextStep.onAction}
              className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4ADE80] ${
                nextStep.tone === "danger"
                  ? "bg-red-500/20 hover:bg-red-500/30 border border-red-400/50 text-white"
                  : nextStep.tone === "warning"
                    ? "bg-[#F59E0B]/20 hover:bg-[#F59E0B]/30 border border-[#F59E0B]/50 text-[#FEF3C7]"
                    : "bg-[#113224] hover:bg-[#15402E] border border-[#226346] text-white"
              }`}
            >
              {nextStep.actionText}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </section>

          {/* Zone 3: Focused 4-Metric Business Snapshot */}
          <section
            aria-label="Business snapshot"
            className="grid grid-cols-2 lg:grid-cols-4 gap-6 py-5 border-y border-[#143325]"
          >
            <div>
              <p className="text-xs text-slate-400">Unit margin</p>
              <p
                className={`mt-1 font-mono text-2xl font-semibold tabular-nums ${
                  stats.marginPerUnit <= 0 ? "text-red-300" : "text-white"
                }`}
              >
                {stats.marginPerUnit < 0
                  ? `-₹${Math.abs(stats.marginPerUnit)}`
                  : `₹${stats.marginPerUnit}`}
              </p>
              <p
                className={`text-xs mt-0.5 tabular-nums ${
                  stats.isLossMaking
                    ? "text-red-300 font-semibold"
                    : stats.isBreakEvenOnly
                      ? "text-amber-300 font-semibold"
                      : "text-slate-400"
                }`}
              >
                {stats.isLossMaking
                  ? `${stats.marginPct}% · Loss per unit`
                  : stats.isBreakEvenOnly
                    ? "0% · Break-even only"
                    : `${stats.marginPct}% of ₹${profile.unitEconomics.sellingPrice} price`}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400 tabular-nums">
                For ₹{stats.profitGoal.toLocaleString("en-IN")}/mo profit
              </p>
              <p
                className={`mt-1 font-mono text-2xl font-semibold tabular-nums ${
                  stats.marginPerUnit <= 0 ? "text-red-300" : "text-white"
                }`}
              >
                {stats.marginPerUnit > 0
                  ? `${stats.dailyOrdersFor10k} / day`
                  : stats.isLossMaking
                    ? "Loss-Making"
                    : "Zero Margin"}
              </p>
              <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                {stats.isLossMaking
                  ? "Unrecoverable loss per sale"
                  : stats.isBreakEvenOnly
                    ? "Raise price above unit cost"
                    : stats.paybackDays === -1
                      ? "Fix margin before scaling"
                      : stats.paybackDays === 0
                        ? "Payback: Instant (₹0 setup)"
                        : `Payback ~${stats.paybackDays} days`}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">
                {appMode === "demo" ? "Sample traction" : "Real traction"}
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white">
                {paidOrders} paid · ₹{totalRevenue.toLocaleString("en-IN")}
              </p>
              <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                {repeatOrders} repeat · {x402Count} evidence checks
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">GST status check</p>
              <p className="mt-1 font-display text-xl font-bold text-white">
                {stats.gstStatus === "LIKELY_REQUIRED"
                  ? "Likely required"
                  : stats.gstStatus === "VERIFY_REQUIRED"
                    ? "Verify triggers"
                    : stats.gstStatus === "APPROACHING"
                      ? "Approaching limit"
                      : "Conditional"}
              </p>
              <p className="text-xs text-slate-400 mt-0.5 truncate">
                {profile.stateName || "State pending"} ·{" "}
                {profile.unitEconomics.gstCategory}
              </p>
            </div>
          </section>

          {/* Zone 4: Main Workspace (Mitra Chat + Compact Right Rail) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Mitra Co-Founder Chat */}
            <section className="lg:col-span-8 rounded-2xl bg-[#08130E]/85 border border-[#194230] overflow-hidden flex flex-col">
              <div className="px-5 py-4 border-b border-[#194230] flex items-center justify-between gap-3 bg-[#07120E]">
                <div className="flex items-center gap-3 min-w-0">
                  <AiBotAvatar
                    size={36}
                    mood={listening ? "listening" : loading ? "thinking" : "idle"}
                    variant="dark"
                  />
                  <div className="min-w-0">
                    <h2 className="font-display text-base font-extrabold text-white truncate">
                      Mitra
                    </h2>
                    <p className="text-xs text-slate-400 truncate">
                      Co-founder advice &amp; instant math ·{" "}
                      {langSetting === "auto"
                        ? `Auto (${pack.nativeName})`
                        : pack.nativeName}
                    </p>
                  </div>
                </div>
              </div>

              {/* Messages List */}
              <div className="px-5 py-5 space-y-4 max-h-[400px] min-h-[280px] overflow-y-auto">
                {messages.map((m) => {
                  const isUser = m.role === "user";
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                    >
                      <div
                        className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                          isUser
                            ? "bg-[#0E291E] text-white border border-[#1F5940]"
                            : m.proactive
                              ? "bg-[#0F291E] border border-[#F59E0B]/40 text-slate-100"
                              : "bg-[#0C1F17]/90 border border-[#1D4F39] text-slate-100"
                        }`}
                      >
                        {!isUser && m.proactive && (
                          <p className="text-[11px] font-semibold text-[#FBBF24] mb-1">
                            Proactive check-in
                          </p>
                        )}
                        {isUser ? m.text : renderRichText(m.text)}
                      </div>
                      <div className="mt-1 px-1 flex items-center gap-2 text-[11px] text-slate-400 font-mono tabular-nums">
                        <span>{m.timestamp}</span>
                        {m.trace && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedTrace(m.trace!);
                              setTraceOpen(true);
                            }}
                            className="text-slate-400 hover:text-[#4ADE80] hover:underline cursor-pointer"
                          >
                            View details
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}

                {loading && (
                  <div className="flex items-start">
                    <div className="rounded-2xl px-4 py-3 bg-[#0C1F17]/90 border border-[#1D4F39] text-xs text-slate-300 flex items-center gap-2">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#4ADE80]" />
                      Thinking through your numbers…
                    </div>
                  </div>
                )}

                {error && (
                  <div className="rounded-xl px-4 py-3 bg-red-950/60 border border-red-500/40 text-xs text-red-200">
                    {error}
                  </div>
                )}

                <div ref={endRef} />
              </div>

              {/* Quick Chips */}
              <div className="px-5 pb-3 flex items-center gap-2 overflow-x-auto">
                {pack.quickChips.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    disabled={loading}
                    onClick={() => onSendMessage(chip)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#0C1F17]/90 border border-[#1D4F39] text-[#4ADE80] hover:bg-[#133627] hover:border-[#00E676] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              {/* Composer */}
              <form
                onSubmit={handleSubmit}
                className="p-4 border-t border-[#194230] bg-[#06100C] flex items-center gap-2"
              >
                <button
                  type="button"
                  onClick={handleVoice}
                  title={pack.listenLabel}
                  aria-label={pack.listenLabel}
                  className={`p-2.5 rounded-lg border transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00E676] ${
                    listening
                      ? "bg-[#F59E0B]/20 text-[#FCD34D] border-[#F59E0B]"
                      : "bg-[#0C1F17] text-slate-100 border-[#1D4F39] hover:border-[#00E676]"
                  }`}
                >
                  {listening ? (
                    <MicOff className="w-4 h-4" />
                  ) : (
                    <Mic className="w-4 h-4" />
                  )}
                </button>
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={pack.chatPlaceholder}
                  className="flex-1 px-3.5 py-2.5 rounded-lg text-sm bg-[#06100C] border border-[#1D4F39] text-white placeholder:text-slate-400 focus:outline-none focus:border-[#00E676]"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || loading}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-bold emerald-shine-btn disabled:opacity-40 transition-all cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  {pack.sendLabel}
                </button>
              </form>

              {/* Quiet, tucked-away Calculation Details Toggle */}
              <div className="px-5 py-2.5 border-t border-[#122C20] bg-[#040A08] flex items-center justify-between gap-2 text-xs text-slate-400">
                <span>Grounded math &amp; policy references</span>
                <button
                  type="button"
                  onClick={() => setTraceOpen((v) => !v)}
                  className="inline-flex items-center gap-1 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {traceOpen
                    ? "Hide calculation details"
                    : "Show calculation details"}
                  {traceOpen ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              {traceOpen && (
                <div className="px-5 py-4 bg-[#030706] text-slate-100 border-t border-[#143325] space-y-3 text-xs font-mono">
                  {!latestTrace ? (
                    <p className="text-slate-300 font-sans">
                      Send a question or tap a quick chip above to inspect the
                      exact figures and policy references used.
                    </p>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-300">
                        <span>
                          Lang:{" "}
                          <strong className="text-[#FCD34D]">
                            {latestTrace.detectedLang.toUpperCase()}
                          </strong>
                        </span>
                        <span>
                          Rule:{" "}
                          <strong className="text-white">
                            {latestTrace.routerRule}
                          </strong>
                        </span>
                        <span>
                          Path:{" "}
                          <strong className="text-[#4ADE80]">
                            {latestTrace.path}
                          </strong>
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                        <div className="p-3 rounded-lg bg-black/25 border border-white/10">
                          <p className="text-[11px] text-slate-400 mb-1 font-sans">
                            Computed figures
                          </p>
                          <pre className="text-[11px] overflow-x-auto text-emerald-200 leading-relaxed">
                            {JSON.stringify(latestTrace.jevJson, null, 2)}
                          </pre>
                        </div>
                        <div className="p-3 rounded-lg bg-black/25 border border-white/10 space-y-2">
                          <div>
                            <p className="text-[11px] text-slate-400 mb-1 font-sans">
                              Sources referenced
                            </p>
                            <ul className="space-y-1 text-[11px] text-[#FCD34D]">
                              {latestTrace.ragChunks.map((c) => (
                                <li key={c.id}>
                                  {c.id} · {c.title}
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div className="pt-2 border-t border-white/10 text-[11px] text-slate-200 font-sans">
                            {latestTrace.finalWriterSummary}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[11px] text-slate-300 pt-1 tabular-nums">
                        <span>Latency: {latestTrace.latencyMs}ms</span>
                        <span>Est. tokens: {latestTrace.estTokens}</span>
                        <span className="text-emerald-300">
                          Est. saved: ₹{latestTrace.rupeesSaved}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              )}
            </section>

            {/* Right Rail: Launch Progress + Compact CapEx Swaps (single elevation) */}
            <aside className="lg:col-span-4 rounded-2xl bg-[#08130E]/85 border border-[#194230] divide-y divide-[#143325]">
              {/* Launch Progress */}
              <div className="p-5">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-base font-extrabold text-white">
                    Launch Progress
                  </h2>
                  <span className="font-mono text-xs text-slate-400 tabular-nums">
                    {completedProgress}/{progressItems.length}
                  </span>
                </div>

                <ul className="mt-3 divide-y divide-[#122C20]">
                  {progressItems.map((item) => (
                    <li key={item.id} className="py-2.5 first:pt-1 last:pb-0">
                      {item.tab ? (
                        <button
                          type="button"
                          onClick={() => onNavigateTab(item.tab!)}
                          className="w-full flex items-center justify-between gap-3 text-left group cursor-pointer"
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            {item.done ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                            ) : (
                              <Circle className="w-4 h-4 text-slate-500 shrink-0" />
                            )}
                            <span
                              className={`text-xs font-medium truncate group-hover:text-white transition-colors ${
                                item.done ? "text-slate-300" : "text-slate-200"
                              }`}
                            >
                              {item.label}
                            </span>
                          </span>
                          <span className="text-[11px] text-slate-400 group-hover:text-[#4ADE80] tabular-nums shrink-0 whitespace-nowrap">
                            {item.meta}
                          </span>
                        </button>
                      ) : (
                        <div className="flex items-center justify-between gap-3">
                          <span className="flex items-center gap-2.5 min-w-0">
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                            <span className="text-xs font-medium text-slate-300 truncate">
                              {item.label}
                            </span>
                          </span>
                          <span className="text-[11px] text-slate-400 shrink-0 whitespace-nowrap">
                            {item.meta}
                          </span>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Compact CapEx Asset Swaps */}
              <div className="p-5">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-base font-extrabold text-white">
                    CapEx Asset Swaps
                  </h2>
                  <span className="font-mono text-xs font-semibold text-[#FBBF24] tabular-nums">
                    −₹{stats.totalCapExSaved.toLocaleString("en-IN")}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                  Lean local options keeping launch inside ₹
                  {profile.capital.toLocaleString("en-IN")}.
                </p>

                {profile.capExSwaps.length === 0 ? (
                  <p className="mt-3 text-xs text-slate-400">
                    No asset swaps listed yet. Edit business details to generate
                    lean alternatives.
                  </p>
                ) : (
                  <div className="mt-3 divide-y divide-[#122C20]">
                    {visibleSwaps.map((swap) => (
                      <div key={swap.id} className="py-3 first:pt-1 last:pb-0">
                        <div className="flex items-baseline justify-between gap-2 text-xs">
                          <span className="font-semibold text-slate-100">
                            {swap.item}
                          </span>
                          <span
                            className={`font-mono tabular-nums font-semibold shrink-0 ${
                              swap.leanCost === 0
                                ? "text-emerald-300"
                                : "text-[#4ADE80]"
                            }`}
                          >
                            {swap.leanCost === 0
                              ? "₹0 (Owned)"
                              : `₹${swap.leanCost.toLocaleString("en-IN")}`}
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 mt-0.5">
                          {swap.leanOption}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                          {swap.note}{" "}
                          <span className="line-through text-slate-500 font-mono tabular-nums">
                            ₹{swap.traditionalCost.toLocaleString("en-IN")}
                          </span>
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {hiddenSwapCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowAllSwaps((v) => !v)}
                    className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[#4ADE80] hover:text-white cursor-pointer"
                  >
                    {showAllSwaps
                      ? "Show fewer swaps"
                      : `Show ${hiddenSwapCount} more ${hiddenSwapCount === 1 ? "swap" : "swaps"}`}
                    {showAllSwaps ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
