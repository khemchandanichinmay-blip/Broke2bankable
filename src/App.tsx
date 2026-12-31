/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Download,
  FileText,
  FlaskConical,
  Plus,
  Presentation,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { BetaPmfView } from "./components/BetaPmfView";
import { DailySprintView } from "./components/DailySprintView";
import { EmeraldWaveBackdrop } from "./components/EmeraldWaveBackdrop";
import { FloatingAiBot } from "./components/FloatingAiBot";
import { GrantsRagView } from "./components/GrantsRagView";
import { MarketIntelligenceView } from "./components/MarketIntelligenceView";
import { OnboardingWizard } from "./components/OnboardingWizard";
import { OverviewCoFounder } from "./components/OverviewCoFounder";
import { PitchDeckModal } from "./components/PitchDeckModal";
import { X402OracleView } from "./components/X402OracleView";
import {
  DEFAULT_GST_FLAGS,
  getBaseThresholdForState,
  GstProfileFlags,
  SupplyType,
} from "./lib/gst";
import { LANG_PACKS } from "./lib/i18n";
import { runCoFounderPipeline } from "./lib/pipeline";
import {
  buildSprintTasks,
  createInitialDemoState,
  createInitialRealState,
} from "./lib/templates";
import {
  AppMode,
  AppTab,
  BetaTester,
  ChatMessage,
  FounderProfile,
  GrantScheme,
  LangCode,
  LangSetting,
  PersistedState,
  SprintTask,
  X402Receipt,
} from "./types/b2b";

const MODE_STORAGE_KEY = "b2b_app_mode_v1";
const REAL_STORAGE_KEY = "b2b_cofounder_real_v1";
const DEMO_STORAGE_KEY = "b2b_cofounder_demo_v2";
const LEGACY_V3_STORAGE_KEY = "b2b_cofounder_v3";

function storageKeyForMode(mode: AppMode): string {
  return mode === "demo" ? DEMO_STORAGE_KEY : REAL_STORAGE_KEY;
}

function loadInitialMode(): AppMode {
  try {
    const saved = window.localStorage.getItem(MODE_STORAGE_KEY);
    return saved === "demo" ? "demo" : "real";
  } catch {
    return "real";
  }
}

const VALID_TESTER_STAGES = new Set<BetaTester["stage"]>([
  "scanned",
  "interested",
  "paid",
  "repeat",
]);

function sanitizeTesters(raw: unknown): BetaTester[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> =>
      Boolean(item && typeof item === "object")
    )
    .map((item) => {
      const stage = VALID_TESTER_STAGES.has(item.stage as BetaTester["stage"])
        ? (item.stage as BetaTester["stage"])
        : "scanned";
      const amt = Number(item.orderAmount);
      return {
        id: typeof item.id === "string" ? item.id.slice(0, 64) : `t-${Date.now()}`,
        name: typeof item.name === "string" ? item.name.slice(0, 80) : "Tester",
        phone: typeof item.phone === "string" ? item.phone.slice(0, 20) : "—",
        segment: typeof item.segment === "string" ? item.segment.slice(0, 50) : "Campus",
        stage,
        orderAmount: Number.isFinite(amt) && amt >= 0 ? amt : 0,
        note: typeof item.note === "string" ? item.note.slice(0, 240) : "",
        date: typeof item.date === "string" ? item.date.slice(0, 20) : "",
      };
    })
    .slice(0, 500);
}

function sanitizeProfileNumbers(
  merged: FounderProfile,
  fallback: FounderProfile
): FounderProfile {
  const spRaw = Number(merged.unitEconomics?.sellingPrice);
  const vcRaw = Number(merged.unitEconomics?.variableCost);
  const fdcRaw = Number(merged.unitEconomics?.fixedDailyCost);
  const capRaw = Number(merged.capital);
  const hrsRaw = Number(merged.dailyHours);
  const sellingPrice = Number.isFinite(spRaw) && spRaw >= 0 ? spRaw : fallback.unitEconomics.sellingPrice;
  const variableCost = Number.isFinite(vcRaw) && vcRaw >= 0 ? vcRaw : fallback.unitEconomics.variableCost;
  const fixedDailyCost = Number.isFinite(fdcRaw) && fdcRaw >= 0 ? fdcRaw : fallback.unitEconomics.fixedDailyCost;
  return {
    ...merged,
    capital: Number.isFinite(capRaw) && capRaw >= 0 ? capRaw : fallback.capital,
    dailyHours: Number.isFinite(hrsRaw) && hrsRaw >= 0 ? hrsRaw : fallback.dailyHours,
    unitEconomics: {
      ...fallback.unitEconomics,
      ...merged.unitEconomics,
      sellingPrice,
      variableCost,
      fixedDailyCost,
      // Always preserve true margin (including negative loss-making values)
      marginPerUnit: sellingPrice - variableCost,
    },
  };
}

function loadStateForMode(mode: AppMode): PersistedState {
  const base =
    mode === "demo" ? createInitialDemoState() : createInitialRealState();
  try {
    const key = storageKeyForMode(mode);
    const raw = window.localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (!parsed.profile || !Array.isArray(parsed.testers)) {
        return base;
      }
      const profile = sanitizeProfileNumbers(
        { ...base.profile, ...parsed.profile },
        base.profile
      );
      const isLegacyDefaultPoha =
        mode === "real" &&
        (!Array.isArray(parsed.testers) || parsed.testers.length === 0) &&
        (!Array.isArray(parsed.x402Receipts) || parsed.x402Receipts.length === 0) &&
        !parsed.streakDays &&
        profile.ideaTitle === "Protein Poha & Sprout Tiffin" &&
        profile.city === "Jaipur" &&
        profile.capital === 6000 &&
        !profile.targetCustomer;
      if (isLegacyDefaultPoha) {
        return base;
      }
      return {
        ...base,
        ...parsed,
        profile,
        testers: sanitizeTesters(parsed.testers),
        x402Receipts: Array.isArray(parsed.x402Receipts)
          ? parsed.x402Receipts.slice(0, 200)
          : [],
        sprintTasks: Array.isArray(parsed.sprintTasks)
          ? parsed.sprintTasks.slice(0, 100)
          : base.sprintTasks,
        extraQrScans:
          typeof parsed.extraQrScans === "number" &&
          Number.isFinite(parsed.extraQrScans) &&
          parsed.extraQrScans >= 0
            ? Math.floor(parsed.extraQrScans)
            : 0,
      };
    }

    // One-time migration from v3 into real-user workspace so existing users retain progress
    if (mode === "real") {
      const legacyRaw = window.localStorage.getItem(LEGACY_V3_STORAGE_KEY);
      if (legacyRaw) {
        const parsed = JSON.parse(legacyRaw) as Partial<PersistedState>;
        if (parsed.profile) {
          const profile = sanitizeProfileNumbers(
            { ...base.profile, ...parsed.profile },
            base.profile
          );
          return {
            ...base,
            ...parsed,
            profile,
            x402Receipts: Array.isArray(parsed.x402Receipts)
              ? parsed.x402Receipts.slice(0, 200)
              : [],
            sprintTasks: Array.isArray(parsed.sprintTasks)
              ? parsed.sprintTasks.slice(0, 100)
              : base.sprintTasks,
            testers: sanitizeTesters(parsed.testers),
            extraQrScans:
              typeof parsed.extraQrScans === "number" &&
              Number.isFinite(parsed.extraQrScans) &&
              parsed.extraQrScans >= 0
                ? Math.floor(parsed.extraQrScans)
                : 0,
          };
        }
      }
    }

    return base;
  } catch {
    return base;
  }
}

function timeNow(): string {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

const STAGE_NEXT: Record<BetaTester["stage"], BetaTester["stage"]> = {
  scanned: "interested",
  interested: "paid",
  paid: "repeat",
  repeat: "scanned",
};

export default function App() {
  const [appMode, setAppMode] = useState<AppMode>(loadInitialMode);
  const [state, setState] = useState<PersistedState>(() =>
    loadStateForMode(loadInitialMode())
  );
  const [activeTab, setActiveTab] = useState<AppTab>("cofounder");
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardMode, setWizardMode] = useState<"new" | "edit">("new");
  const [deckOpen, setDeckOpen] = useState(false);

  const openNewIdeaWizard = () => {
    setWizardMode("new");
    setWizardOpen(true);
  };

  const openEditBusinessWizard = () => {
    setWizardMode(state.hasOnboarded ? "edit" : "new");
    setWizardOpen(true);
  };

  const effectiveLang: LangCode =
    state.langSetting === "auto" ? "en" : state.langSetting;

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: "welcome-1",
      role: "assistant",
      proactive: true,
      lang: effectiveLang,
      timestamp: timeNow(),
      text: LANG_PACKS[effectiveLang].welcomeMessage(
        state.profile.ideaTitle,
        state.profile.city,
        state.profile.capital
      ),
    },
  ]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [botOpen, setBotOpen] = useState(false);
  const [botUnread, setBotUnread] = useState(0);
  const [peekMessage, setPeekMessage] = useState<ChatMessage | null>(null);
  const [zipStatus, setZipStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [pdfStatus, setPdfStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const botOpenRef = useRef(botOpen);
  botOpenRef.current = botOpen;
  const hydratedReceiptsRef = useRef(false);

  // Persist active mode & its isolated workspace state to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(MODE_STORAGE_KEY, appMode);
      window.localStorage.setItem(
        storageKeyForMode(appMode),
        JSON.stringify(state)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [appMode, state]);

  // Sync persisted x402 receipts from server's x402_receipts.json (real mode only)
  useEffect(() => {
    if (appMode !== "real" || hydratedReceiptsRef.current) return;
    hydratedReceiptsRef.current = true;
    fetch("/api/x402/receipts?mode=real")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.receipts) && data.receipts.length > 0) {
          setState((prev) => ({ ...prev, x402Receipts: data.receipts }));
        }
      })
      .catch(() => {
        // Offline-first: ignore server fetch failure cleanly
      });
  }, [appMode]);

  const paidOrders = state.testers.filter(
    (t) => t.stage === "paid" || t.stage === "repeat"
  ).length;
  const repeatOrders = state.testers.filter((t) => t.stage === "repeat").length;
  const totalRevenue = state.testers.reduce(
    (sum, t) =>
      t.stage === "paid" || t.stage === "repeat" ? sum + t.orderAmount : sum,
    0
  );
  const sprintDone = state.sprintTasks.filter((t) => t.completed).length;
  const sprintTotal = state.sprintTasks.length;

  const handleSendMessage = useCallback(
    async (text: string, isProactive = false) => {
      const nextHistory = isProactive
        ? messages
        : [
            ...messages,
            {
              id: `u-${Date.now()}`,
              role: "user" as const,
              text,
              lang: effectiveLang,
              timestamp: timeNow(),
            },
          ];

      if (!isProactive) {
        setMessages(nextHistory);
      }

      setChatLoading(true);
      setChatError(null);

      try {
        const result = await runCoFounderPipeline({
          message: text,
          langSetting: state.langSetting,
          fallbackLang: effectiveLang,
          profile: state.profile,
          testers: state.testers,
          history: nextHistory,
          isProactive,
        });

        const newAssistantMsg: ChatMessage = {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: result.reply,
          lang: result.lang,
          proactive: isProactive,
          trace: result.trace,
          timestamp: timeNow(),
        };

        setMessages((prev) => [...prev, newAssistantMsg]);

        if (!botOpenRef.current && isProactive) {
          setBotUnread((c) => c + 1);
          setPeekMessage(newAssistantMsg);
        }
      } catch (err) {
        setChatError(
          err instanceof Error
            ? err.message
            : "Could not reach Co-Founder AI."
        );
      } finally {
        setChatLoading(false);
      }
    },
    [effectiveLang, messages, state.langSetting, state.profile, state.testers]
  );

  const handleProactivePing = () => {
    const label = state.profile.ideaTitle.trim() || "my new business";
    const prompt =
      effectiveLang === "hi"
        ? `मेरे बिज़नेस (${label}) के लाइव नंबर और ${paidOrders} paid orders देखकर एक सबसे ज़रूरी अगला कदम बताओ।`
        : effectiveLang === "ta"
          ? `எனது வணிக (${label}) எண்கள் மற்றும் ${paidOrders} paid orders அடிப்படையில் அடுத்த சிறந்த நடவடிக்கையை கூறு.`
          : effectiveLang === "bn"
            ? `আমার ব্যবসা (${label}) ও ${paidOrders} paid orders দেখে পরের সবচেয়ে জরুরি পদক্ষেপটি বলো।`
            : `Review ${label} (${paidOrders} paid orders, ${state.x402Receipts.length} x402 receipts) and proactively give me the single highest-ROI next move today.`;
    handleSendMessage(prompt, true);
  };

  const handleCompleteOnboarding = (newProfile: FounderProfile) => {
    const newTasks = buildSprintTasks(newProfile.dailyHours, newProfile);
    setState((prev) => ({
      ...prev,
      hasOnboarded: true,
      profile: newProfile,
      sprintTasks: newTasks,
    }));
    setWizardOpen(false);
    setActiveTab("cofounder");
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: "assistant",
        proactive: true,
        lang: effectiveLang,
        timestamp: timeNow(),
        text: LANG_PACKS[effectiveLang].welcomeMessage(
          newProfile.ideaTitle,
          newProfile.city,
          newProfile.capital
        ),
      },
    ]);
  };

  const handleBuyReceipt = (receipt: X402Receipt) => {
    setState((prev) => ({
      ...prev,
      x402Receipts: [receipt, ...prev.x402Receipts],
    }));
  };

  const handleUpdateCap = (cap: number) => {
    setState((prev) => ({ ...prev, x402CapRupees: cap }));
  };

  const handleAddTester = (entry: Omit<BetaTester, "id" | "date">) => {
    setState((prev) => ({
      ...prev,
      testers: [
        {
          ...entry,
          id: `t-${Date.now()}`,
          date: new Date().toISOString().slice(0, 10),
        },
        ...prev.testers,
      ],
    }));
  };

  const handleCycleStage = (id: string) => {
    setState((prev) => ({
      ...prev,
      testers: prev.testers.map((t) => {
        if (t.id !== id) return t;
        const nextStage = STAGE_NEXT[t.stage];
        const nextAmt =
          nextStage === "repeat"
            ? prev.profile.unitEconomics.sellingPrice * 2
            : nextStage === "paid"
              ? prev.profile.unitEconomics.sellingPrice
              : 0;
        return { ...t, stage: nextStage, orderAmount: nextAmt };
      }),
    }));
  };

  const handleDeleteTester = (id: string) => {
    setState((prev) => ({
      ...prev,
      testers: prev.testers.filter((t) => t.id !== id),
    }));
  };

  const handleToggleTask = (id: string) => {
    const today = new Date().toISOString().slice(0, 10);
    setState((prev) => {
      const nextTasks = prev.sprintTasks.map((t) =>
        t.id === id ? { ...t, completed: !t.completed } : t
      );
      const anyDone = nextTasks.some((t) => t.completed);
      const streak =
        anyDone && prev.lastActiveDate !== today
          ? prev.streakDays + 1
          : prev.streakDays;
      return {
        ...prev,
        sprintTasks: nextTasks,
        streakDays: streak,
        lastActiveDate: today,
      };
    });
  };

  const handleAddSprintTask = (
    title: string,
    minutes: number,
    block: SprintTask["block"]
  ) => {
    setState((prev) => ({
      ...prev,
      sprintTasks: [
        ...prev.sprintTasks,
        {
          id: `sp-${Date.now()}`,
          title,
          minutes,
          block,
          impact: "Founder custom focus block",
          completed: false,
        },
      ],
    }));
  };

  const handleDeleteSprintTask = (id: string) => {
    setState((prev) => ({
      ...prev,
      sprintTasks: prev.sprintTasks.filter((t) => t.id !== id),
    }));
  };

  const handleRegenerateSprint = () => {
    setState((prev) => ({
      ...prev,
      sprintTasks: buildSprintTasks(prev.profile.dailyHours, prev.profile),
    }));
  };

  const handleSetLang = (next: LangSetting) => {
    setState((prev) => ({ ...prev, langSetting: next }));
    const code: LangCode = next === "auto" ? "en" : next;
    setMessages((prev) => [
      ...prev,
      {
        id: `lang-${Date.now()}`,
        role: "assistant",
        proactive: true,
        lang: code,
        timestamp: timeNow(),
        text: LANG_PACKS[code].welcomeMessage(
          state.profile.ideaTitle,
          state.profile.city,
          state.profile.capital
        ),
      },
    ]);
  };

  const handleSwitchMode = (nextMode: AppMode) => {
    if (nextMode === appMode) return;
    try {
      window.localStorage.setItem(
        storageKeyForMode(appMode),
        JSON.stringify(state)
      );
      window.localStorage.setItem(MODE_STORAGE_KEY, nextMode);
    } catch {
      // Ignore storage quota errors
    }
    const nextState = loadStateForMode(nextMode);
    const nextLang: LangCode =
      nextState.langSetting === "auto" ? "en" : nextState.langSetting;
    setAppMode(nextMode);
    setState(nextState);
    setChatError(null);
    setPeekMessage(null);
    setMessages([
      {
        id: `mode-${nextMode}-${Date.now()}`,
        role: "assistant",
        proactive: true,
        lang: nextLang,
        timestamp: timeNow(),
        text:
          nextMode === "demo"
            ? `**Demo Mode active.** Exploring **${nextState.profile.ideaTitle}** with sample customers and sample sales. Switch back to **Real-User Mode** anytime — your real workspace stays untouched.`
            : LANG_PACKS[nextLang].welcomeMessage(
                nextState.profile.ideaTitle,
                nextState.profile.city,
                nextState.profile.capital
              ),
      },
    ]);
  };

  const handleResetActiveMode = () => {
    const fresh =
      appMode === "demo" ? createInitialDemoState() : createInitialRealState();
    setState(fresh);
    setChatError(null);
    setPeekMessage(null);
    fetch(`/api/x402/receipts?mode=${appMode}`, { method: "DELETE" }).catch(
      () => {
        // Offline-first: ignore server reset failure cleanly
      }
    );
    setMessages([
      {
        id: `reset-${Date.now()}`,
        role: "assistant",
        proactive: true,
        lang: "en",
        timestamp: timeNow(),
        text:
          appMode === "demo"
            ? `**Demo Mode reset.** Sample customers and sales have been restored for **${fresh.profile.ideaTitle}**.`
            : LANG_PACKS.en.welcomeMessage(
                fresh.profile.ideaTitle,
                fresh.profile.city,
                fresh.profile.capital
              ),
      },
    ]);
  };

  const handleDownloadZip = async () => {
    setZipStatus("loading");
    try {
      const res = await fetch("/api/export/zip");
      if (!res.ok) throw new Error("ZIP unavailable");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "broke2bankable-code.zip";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setZipStatus("done");
      window.setTimeout(() => setZipStatus("idle"), 2500);
    } catch {
      setZipStatus("error");
      window.setTimeout(() => setZipStatus("idle"), 3000);
    }
  };

  const handleDownloadPdf = async () => {
    setPdfStatus("loading");
    try {
      const res = await fetch("/api/export/pdf");
      if (!res.ok) throw new Error("PDF unavailable");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "broke2bankable-working-model.pdf";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setPdfStatus("done");
      window.setTimeout(() => setPdfStatus("idle"), 2500);
    } catch {
      setPdfStatus("error");
      window.setTimeout(() => setPdfStatus("idle"), 3000);
    }
  };

  const pack = LANG_PACKS[effectiveLang];
  const navItems: Array<{ id: AppTab; label: string }> = [
    { id: "cofounder", label: pack.nav.cofounder },
    { id: "oracle", label: pack.nav.oracle },
    { id: "beta", label: pack.nav.beta },
    { id: "grants", label: pack.nav.grants },
    { id: "sprint", label: pack.nav.sprint },
    { id: "market", label: pack.nav.market },
  ];

  return (
    <div className="min-h-screen flex flex-col b2b-canvas-bg text-[#ECFDF5]">
      <EmeraldWaveBackdrop />

      {/* Top Bar Contract: Single row, 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-[#020504]/85 backdrop-blur-xl border-b border-[#143325] no-print">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab("cofounder")}
            className="font-display text-xl font-extrabold tracking-tight text-white hover:text-[#4ADE80] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Broke2<span className="text-[#00E676] emerald-text-glow">Bankable</span>
          </button>

          {/* Zone 2: 6 concise single-line nav links */}
          <nav
            className="hidden lg:flex items-center gap-5 xl:gap-6"
            aria-label="Primary navigation"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-1 text-xs lg:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? "text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute left-0 right-0 -bottom-[21px] h-[2.5px] bg-[#00E676] shadow-[0_0_12px_rgba(0,230,118,0.85)]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Pitch Deck + Primary action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDeckOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-[#0B241A] text-[#4ADE80] border border-[#1E523B] hover:border-[#00E676] hover:text-white hover:shadow-[0_0_16px_-4px_rgba(0,230,118,0.45)] transition-all whitespace-nowrap shrink-0 cursor-pointer"
              title="Open 12-Slide Hackathon Pitch Deck & Download PPTX"
            >
              <Presentation className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Pitch Deck</span>
            </button>
            <button
              type="button"
              onClick={openNewIdeaWizard}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-extrabold emerald-shine-btn transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              {pack.newIdeaBtn}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile & tablet horizontal tab strip */}
      <div className="relative z-20 lg:hidden px-4 py-2 flex items-center gap-2 overflow-x-auto border-b border-[#143325] bg-[#06100C]/90 no-print">
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                active
                  ? "bg-[#00E676] text-[#020504] shadow-[0_0_12px_rgba(0,230,118,0.5)]"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Persistent Clearly Visible Mode Banner (Demo Mode vs Real-User Mode) */}
      <div
        role="status"
        aria-live="polite"
        className={`relative z-10 no-print border-b transition-colors ${
          appMode === "demo"
            ? "bg-[#3B2606]/95 border-[#F59E0B]/60 text-[#FEF3C7]"
            : "bg-[#07110D]/90 border-[#153828] text-slate-200"
        }`}
      >
        <div className="max-w-[1240px] mx-auto px-4 sm:px-8 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            {appMode === "demo" ? (
              <>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded font-mono font-extrabold tracking-wider bg-[#F59E0B] text-[#020504] shrink-0">
                  <FlaskConical className="w-3.5 h-3.5 stroke-[2.5]" />
                  DEMO MODE
                </span>
                <span className="text-[#FDE68A] font-medium">
                  Showing sample data ({state.testers.length} sample customers · ₹
                  {totalRevenue.toLocaleString("en-IN")} sample sales). Kept separate from your real workspace.
                </span>
              </>
            ) : (
              <>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded font-mono font-extrabold tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 shrink-0">
                  <ShieldCheck className="w-3.5 h-3.5 stroke-[2.5]" />
                  REAL-USER MODE
                </span>
                <span className="text-slate-300 font-medium tabular-nums">
                  Clean live workspace ({state.testers.length} customers · ₹
                  {totalRevenue.toLocaleString("en-IN")} sales). No demo data loaded.
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {appMode === "demo" ? (
              <>
                <button
                  type="button"
                  onClick={handleResetActiveMode}
                  className="px-3 py-1 rounded-md text-xs font-semibold text-[#FDE68A] border border-[#F59E0B]/40 hover:bg-[#F59E0B]/15 cursor-pointer whitespace-nowrap"
                >
                  Reset Demo
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchMode("real")}
                  className="px-3 py-1 rounded-md text-xs font-bold bg-white text-[#020504] hover:bg-slate-100 cursor-pointer whitespace-nowrap"
                >
                  Switch to Real-User Mode
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => handleSwitchMode("demo")}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-bold bg-[#F59E0B]/15 text-[#FCD34D] border border-[#F59E0B]/40 hover:bg-[#F59E0B]/25 cursor-pointer whitespace-nowrap"
              >
                <FlaskConical className="w-3.5 h-3.5" />
                Try Demo Mode
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="relative z-10 flex-1 w-full max-w-[1240px] mx-auto px-4 sm:px-8 py-7 sm:py-9">
        {activeTab === "cofounder" && (
          <OverviewCoFounder
            profile={state.profile}
            langSetting={state.langSetting}
            effectiveLang={effectiveLang}
            messages={messages}
            loading={chatLoading}
            error={chatError}
            streakDays={state.streakDays}
            x402Count={state.x402Receipts.length}
            paidOrders={paidOrders}
            repeatOrders={repeatOrders}
            totalRevenue={totalRevenue}
            sprintDone={sprintDone}
            sprintTotal={sprintTotal}
            appMode={appMode}
            hasOnboarded={state.hasOnboarded}
            onSendMessage={(text) => handleSendMessage(text, false)}
            onProactivePing={handleProactivePing}
            onOpenWizard={openEditBusinessWizard}
            onSwitchToDemo={() => handleSwitchMode("demo")}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === "oracle" && (
          <X402OracleView
            profile={state.profile}
            appMode={appMode}
            capRupees={state.x402CapRupees}
            priorProb={state.priorProb}
            receipts={state.x402Receipts}
            onBuyReceipt={handleBuyReceipt}
            onUpdateCap={handleUpdateCap}
          />
        )}

        {activeTab === "beta" && (
          <BetaPmfView
            profile={state.profile}
            lang={effectiveLang}
            appMode={appMode}
            testers={state.testers}
            extraQrScans={state.extraQrScans}
            onAddTester={handleAddTester}
            onCycleStage={handleCycleStage}
            onDeleteTester={handleDeleteTester}
            onBumpScans={() =>
              setState((prev) => ({
                ...prev,
                extraQrScans: prev.extraQrScans + 1,
              }))
            }
          />
        )}

        {activeTab === "grants" && (
          <GrantsRagView
            profile={state.profile}
            lang={effectiveLang}
            paidOrders={paidOrders}
            repeatOrders={repeatOrders}
            x402Buys={state.x402Receipts.length}
            activeScheme={state.activeScheme}
            onSelectScheme={(id: GrantScheme["id"]) =>
              setState((prev) => ({ ...prev, activeScheme: id }))
            }
            onToggleUdyam={() =>
              setState((prev) => ({
                ...prev,
                profile: {
                  ...prev.profile,
                  udyamRegistered: !prev.profile.udyamRegistered,
                },
              }))
            }
            onUpdateGstProfile={(patch: {
              stateName?: string;
              gstCategory?: SupplyType;
              gstProfile?: GstProfileFlags;
            }) =>
              setState((prev) => {
                const nextState = patch.stateName ?? prev.profile.stateName;
                const nextCategory =
                  patch.gstCategory ?? prev.profile.unitEconomics.gstCategory;
                const nextFlags =
                  patch.gstProfile ??
                  prev.profile.gstProfile ??
                  DEFAULT_GST_FLAGS;
                const hasCompulsory =
                  nextFlags.reverseChargeOrAgent ||
                  (nextFlags.interStateSupply && nextCategory !== "services");
                const nextThreshold = hasCompulsory
                  ? null
                  : getBaseThresholdForState(
                      nextState,
                      nextCategory,
                      nextFlags.excludedGoods
                    );
                return {
                  ...prev,
                  profile: {
                    ...prev.profile,
                    stateName: nextState,
                    gstProfile: nextFlags,
                    unitEconomics: {
                      ...prev.profile.unitEconomics,
                      gstCategory: nextCategory,
                      gstThreshold: nextThreshold,
                    },
                  },
                };
              })
            }
          />
        )}

        {activeTab === "sprint" && (
          <DailySprintView
            profile={state.profile}
            tasks={state.sprintTasks}
            streakDays={state.streakDays}
            onToggleTask={handleToggleTask}
            onAddTask={handleAddSprintTask}
            onDeleteTask={handleDeleteSprintTask}
            onRegenerate={handleRegenerateSprint}
          />
        )}

        {activeTab === "market" && (
          <MarketIntelligenceView
            profile={state.profile}
            onNavigateGrants={() => setActiveTab("grants")}
          />
        )}
      </main>

      {/* Quiet Footer with Language Switcher */}
      <footer className="relative z-10 border-t border-[#143325] bg-[#030706]/85 backdrop-blur-md no-print">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-8 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-400 font-medium">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="font-extrabold text-white">Broke2Bankable</span>
            <span aria-hidden="true">·</span>
            <div className="flex flex-wrap items-center gap-2">
              <span>Language:</span>
              {(
                [
                  { id: "auto", label: "Auto" },
                  { id: "en", label: "EN" },
                  { id: "hi", label: "हिन्दी" },
                  { id: "ta", label: "தமிழ்" },
                  { id: "bn", label: "বাংলা" },
                ] as Array<{ id: LangSetting; label: string }>
              ).map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => handleSetLang(l.id)}
                  className={`cursor-pointer ${
                    state.langSetting === l.id
                      ? "text-[#FBBF24] font-bold underline underline-offset-4"
                      : "hover:text-white"
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setDeckOpen(true)}
              className="inline-flex items-center gap-1.5 text-[#00E676] hover:text-white font-bold transition-colors cursor-pointer"
            >
              <Presentation className="w-3.5 h-3.5" />
              Pitch Deck (.PPTX)
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={pdfStatus === "loading"}
              className="inline-flex items-center gap-1.5 text-[#4ADE80] hover:text-white font-bold transition-colors cursor-pointer disabled:opacity-60"
            >
              <FileText className="w-3.5 h-3.5" />
              {pdfStatus === "loading"
                ? "Preparing PDF…"
                : pdfStatus === "done"
                  ? "PDF Downloaded"
                  : pdfStatus === "error"
                    ? "Retry PDF"
                    : "Working Model PDF"}
            </button>
            <button
              type="button"
              onClick={handleDownloadZip}
              disabled={zipStatus === "loading"}
              className="inline-flex items-center gap-1.5 text-[#FBBF24] hover:text-[#FCD34D] font-bold transition-colors cursor-pointer disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5" />
              {zipStatus === "loading"
                ? "Preparing ZIP…"
                : zipStatus === "done"
                  ? "ZIP Downloaded"
                  : zipStatus === "error"
                    ? "Retry ZIP"
                    : "Download ZIP"}
            </button>
            <button
              type="button"
              onClick={handleResetActiveMode}
              className="inline-flex items-center gap-1.5 text-slate-400 hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {appMode === "demo" ? "Reset demo data" : "Reset real data"}
            </button>
          </div>
        </div>
      </footer>

      {/* 5-Step Multilingual Onboarding Wizard */}
      <OnboardingWizard
        open={wizardOpen}
        lang={effectiveLang}
        initialProfile={
          wizardMode === "edit" && state.hasOnboarded
            ? state.profile
            : undefined
        }
        onClose={() => setWizardOpen(false)}
        onComplete={handleCompleteOnboarding}
      />

      {/* Stylish Floating AI Chat Assistant Bot (accessible from every tab) */}
      <FloatingAiBot
        open={botOpen}
        onToggleOpen={(next) => {
          setBotOpen(next);
          if (next) {
            setBotUnread(0);
            setPeekMessage(null);
          }
        }}
        activeTab={activeTab}
        ideaTitle={state.profile.ideaTitle}
        langSetting={state.langSetting}
        effectiveLang={effectiveLang}
        onChangeLang={handleSetLang}
        messages={messages}
        loading={chatLoading}
        error={chatError}
        unreadCount={botUnread}
        peekMessage={peekMessage}
        onDismissPeek={() => setPeekMessage(null)}
        onSendMessage={(text) => handleSendMessage(text, false)}
        onProactivePing={handleProactivePing}
      />

      {/* 12-Slide Interactive Hackathon Pitch Deck + PPTX Export */}
      <PitchDeckModal open={deckOpen} onClose={() => setDeckOpen(false)} />
    </div>
  );
}
