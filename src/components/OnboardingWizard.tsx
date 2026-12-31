import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Mic,
  MicOff,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  ALL_INDIAN_STATES_UTS,
  evaluateGstEligibility,
  SupplyType,
} from "../lib/gst";
import { LANG_PACKS } from "../lib/i18n";
import { CATEGORY_LABELS, generateOfflineBlueprint } from "../lib/templates";
import { FounderProfile, LangCode, VentureCategory } from "../types/b2b";

interface OnboardingWizardProps {
  open: boolean;
  lang: LangCode;
  initialProfile?: FounderProfile;
  onClose: () => void;
  onComplete: (profile: FounderProfile) => void;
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

const STEP_LABELS = [
  "1. Idea",
  "2. Buyers",
  "3. Money",
  "4. Launch",
  "5. Blueprint",
] as const;

const PROBLEM_CHIPS = [
  "Saves time",
  "Cheaper alternative",
  "Healthier / fresher",
  "Hard to find locally",
  "Custom / handmade",
];

const CUSTOMER_CHIPS = [
  "Hostel Students",
  "Gym / Fitness Crew",
  "Working Professionals",
  "Local Families",
  "College Clubs / Events",
];

const CHANNEL_CHIPS = [
  { id: "Campus / Local Pickup", hint: "Zero shipping cost" },
  { id: "WhatsApp Direct", hint: "Direct UPI orders" },
  { id: "Inter-State Shipping", hint: "Affects GST s.24" },
  { id: "E-Commerce / ONDC", hint: "ECO rules apply" },
  { id: "Pop-Up / Events", hint: "Weekend stalls" },
];

const PROFIT_GOALS = [5000, 10000, 20000, 35000];

const ASSET_CHIPS = [
  "Home Kitchen / Mixer",
  "Smartphone + Camera",
  "Laptop / Wi-Fi",
  "Two-Wheeler",
  "Sewing / Craft Tools",
  "Nothing yet",
];

const STAGE_OPTIONS: Array<{
  id: "idea" | "prototype" | "early_sales";
  title: string;
  desc: string;
}> = [
  {
    id: "idea",
    title: "Just an idea",
    desc: "Validating demand before spending cash",
  },
  {
    id: "prototype",
    title: "Sample / Prototype",
    desc: "Tested with friends or family, no repeat sales yet",
  },
  {
    id: "early_sales",
    title: "Early sales",
    desc: "Already have paying buyers and want to scale",
  },
];

const BOTTLENECK_CHIPS = [
  "Getting first 10 buyers",
  "Keeping cost low",
  "Pricing & margins",
  "Packaging / delivery",
  "Compliance & grants",
];

const SAMPLE_IDEAS: Array<{ label: string; category: VentureCategory }> = [
  { label: "Protein Poha Tiffin", category: "food" },
  { label: "Handmade Soy Candles", category: "craft" },
  { label: "Resume & PPT Sprint Service", category: "services" },
  { label: "Sunday Farm-Direct Microgreens", category: "agri" },
  { label: "Curated Campus Thrift Drops", category: "apparel" },
];

export function OnboardingWizard({
  open,
  lang,
  initialProfile,
  onClose,
  onComplete,
}: OnboardingWizardProps) {
  const t = LANG_PACKS[lang].onboarding;

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [ideaText, setIdeaText] = useState("");
  const [problemSolved, setProblemSolved] = useState("");
  const [category, setCategory] = useState<VentureCategory | "">("");

  const [targetCustomer, setTargetCustomer] = useState("");
  const [salesChannels, setSalesChannels] = useState<string[]>([]);
  const [supplyType, setSupplyType] = useState<SupplyType | "">("");
  const [supplyManual, setSupplyManual] = useState(false);
  const [excludedGoods, setExcludedGoods] = useState(false);

  const [capitalInput, setCapitalInput] = useState("");
  const [dailyHoursInput, setDailyHoursInput] = useState("");
  const [monthlyProfitGoalInput, setMonthlyProfitGoalInput] = useState("");
  const [plannedPrice, setPlannedPrice] = useState<string>("");
  const [existingAssets, setExistingAssets] = useState<string[]>([]);

  const [stateName, setStateName] = useState("");
  const [city, setCity] = useState("");
  const [currentStage, setCurrentStage] = useState<
    "idea" | "prototype" | "early_sales" | ""
  >("");
  const [biggestBottleneck, setBiggestBottleneck] = useState("");
  const [whatsapp, setWhatsapp] = useState("");

  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [blueprint, setBlueprint] = useState<FounderProfile | null>(null);
  const [generationMode, setGenerationMode] = useState<"live" | "offline">(
    "offline"
  );

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setIdeaText(initialProfile?.ideaTitle || "");
    setProblemSolved(initialProfile?.problemSolved || "");
    setCategory(initialProfile ? initialProfile.category : "");

    setTargetCustomer(initialProfile?.targetCustomer || "");
    setSalesChannels(
      initialProfile?.salesChannels?.length ? initialProfile.salesChannels : []
    );
    setSupplyType(initialProfile?.unitEconomics.gstCategory || "");
    setSupplyManual(false);
    setExcludedGoods(Boolean(initialProfile?.gstProfile?.excludedGoods));

    setCapitalInput(
      initialProfile && initialProfile.capital > 0
        ? String(initialProfile.capital)
        : ""
    );
    setDailyHoursInput(
      initialProfile && initialProfile.dailyHours > 0
        ? String(initialProfile.dailyHours)
        : ""
    );
    setMonthlyProfitGoalInput(
      initialProfile &&
        initialProfile.monthlyProfitGoal &&
        initialProfile.monthlyProfitGoal > 0
        ? String(initialProfile.monthlyProfitGoal)
        : ""
    );
    setPlannedPrice("");
    setExistingAssets(initialProfile?.existingAssets || []);

    setStateName(initialProfile?.stateName || "");
    setCity(initialProfile?.city || "");
    setCurrentStage(initialProfile?.currentStage || "");
    setBiggestBottleneck(initialProfile?.biggestBottleneck || "");
    setWhatsapp(initialProfile?.whatsapp || "");

    setVoiceNote(null);
    setBlueprint(null);
  }, [open, initialProfile]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleCategoryChange = (next: VentureCategory) => {
    setCategory(next);
    if (!supplyManual) {
      setSupplyType(next === "services" ? "services" : "goods");
    }
  };

  const toggleChannel = (id: string) => {
    setSalesChannels((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleAsset = (asset: string) => {
    if (asset === "Nothing yet") {
      setExistingAssets((prev) =>
        prev.includes("Nothing yet") ? [] : ["Nothing yet"]
      );
      return;
    }
    setExistingAssets((prev) => {
      const cleaned = prev.filter((x) => x !== "Nothing yet");
      return cleaned.includes(asset)
        ? cleaned.filter((x) => x !== asset)
        : [...cleaned, asset];
    });
  };

  const handleVoiceCapture = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechCtor) {
      setVoiceNote("Voice input is not supported in this browser.");
      return;
    }
    setVoiceNote(null);
    const recog = new SpeechCtor();
    recog.lang = LANG_PACKS[lang].speechLocale;
    recog.interimResults = false;
    recog.maxAlternatives = 1;
    setListening(true);

    recog.onresult = (ev) => {
      const spoken = ev.results?.[0]?.[0]?.transcript || "";
      if (spoken) {
        setIdeaText((prev) => (prev ? `${prev} ${spoken}` : spoken));
      }
    };
    recog.onerror = () => {
      setVoiceNote("Could not capture audio. Please type your idea instead.");
      setListening(false);
    };
    recog.onend = () => setListening(false);
    recog.start();
  };

  const handleGenerateBlueprint = async () => {
    setGenerating(true);
    const parsedPrice = Number(plannedPrice);
    const validPrice =
      plannedPrice.trim() !== "" && Number.isFinite(parsedPrice) && parsedPrice >= 10
        ? Math.round(parsedPrice)
        : undefined;
    const cleanCategory = category as VentureCategory;
    const cleanSupplyType = supplyType as SupplyType;
    const cleanStage = currentStage as "idea" | "prototype" | "early_sales";
    const capital = Number(capitalInput);
    const dailyHours = Number(dailyHoursInput);
    const monthlyProfitGoal = Number(monthlyProfitGoalInput);
    const cleanCity = city.trim();
    const activeChannels = salesChannels;
    const activeAssets = existingAssets.filter((a) => a !== "Nothing yet");

    const fallback = generateOfflineBlueprint({
      ideaText: ideaText.trim(),
      category: cleanCategory,
      city: cleanCity,
      stateName,
      capital,
      dailyHours,
      whatsapp: whatsapp.trim(),
      lang,
      problemSolved: problemSolved.trim(),
      targetCustomer: targetCustomer.trim(),
      salesChannels: activeChannels,
      supplyType: cleanSupplyType,
      excludedGoods: cleanSupplyType === "services" ? false : excludedGoods,
      monthlyProfitGoal,
      plannedPrice: validPrice,
      existingAssets: activeAssets,
      currentStage: cleanStage,
      biggestBottleneck: biggestBottleneck.trim(),
    });

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 40_000);
    try {
      const res = await fetch("/api/onboarding/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          ideaText: ideaText.trim(),
          category: cleanCategory,
          city: cleanCity,
          stateName,
          capital,
          dailyHours,
          lang,
          problemSolved: problemSolved.trim(),
          targetCustomer: targetCustomer.trim(),
          salesChannels: activeChannels,
          supplyType: cleanSupplyType,
          excludedGoods: cleanSupplyType === "services" ? false : excludedGoods,
          monthlyProfitGoal,
          plannedPrice: validPrice,
          existingAssets: activeAssets,
          currentStage: cleanStage,
          biggestBottleneck: biggestBottleneck.trim(),
        }),
      });
      if (!res.ok) throw new Error("offline");
      const data = await res.json();
      const swaps = Array.isArray(data.capExSwaps)
        ? data.capExSwaps.map(
            (
              s: {
                item: string;
                traditionalCost: number;
                leanOption: string;
                leanCost: number;
                note: string;
              },
              idx: number
            ) => ({
              id: `swap-${idx + 1}`,
              item: s.item,
              traditionalCost: Math.max(
                0,
                Math.round(Number(s.traditionalCost) || 0)
              ),
              leanOption: s.leanOption,
              leanCost: Math.max(0, Math.round(Number(s.leanCost) || 0)),
              saved: Math.max(
                0,
                Math.round(
                  (Number(s.traditionalCost) || 0) - (Number(s.leanCost) || 0)
                )
              ),
              note: s.note,
            })
          )
        : fallback.capExSwaps;

      const sp =
        validPrice ??
        Math.max(
          10,
          Math.round(Number(data.sellingPrice) || fallback.unitEconomics.sellingPrice)
        );
      const vc = Math.max(
        5,
        Math.round(Number(data.variableCost) || fallback.unitEconomics.variableCost)
      );
      const fdc = Math.max(
        0,
        Math.round(
          Number(data.fixedDailyCost) ?? fallback.unitEconomics.fixedDailyCost
        )
      );
      const realMargin = sp - vc;
      const dailyOrders =
        realMargin > 0
          ? Math.ceil((Number(monthlyProfitGoalInput) / 30 + fdc) / realMargin)
          : 0;

      setBlueprint({
        ...fallback,
        ideaTitle: data.ideaTitle || fallback.ideaTitle,
        betaHeadline: data.betaHeadline || fallback.betaHeadline,
        starterWhatsApp: data.starterWhatsApp || fallback.starterWhatsApp,
        capExSwaps: swaps,
        unitEconomics: {
          ...fallback.unitEconomics,
          sellingPrice: sp,
          variableCost: vc,
          marginPerUnit: realMargin,
          fixedDailyCost: fdc,
          estimatedMonthlyUnits: dailyOrders * 30,
        },
      });
      setGenerationMode("live");
    } catch {
      setBlueprint(fallback);
      setGenerationMode("offline");
    } finally {
      window.clearTimeout(timeoutId);
      setGenerating(false);
      setStep(5);
    }
  };

  const stepHeading =
    step === 1
      ? t.step1Title
      : step === 2
        ? "Who buys & how do you sell?"
        : step === 3
          ? "Budget, goals & assets you own"
          : step === 4
            ? "Location, stage & launch details"
            : t.step3Title;

  const missingStep1: string[] = [];
  if (!ideaText.trim()) missingStep1.push("your idea");
  if (!problemSolved.trim()) missingStep1.push("problem solved");
  if (!category) missingStep1.push("category");

  const missingStep2: string[] = [];
  if (!targetCustomer.trim()) missingStep2.push("primary buyer");
  if (salesChannels.length === 0) missingStep2.push("sales channel");
  if (!supplyType) missingStep2.push("supply type");

  const parsedCapital = Number(capitalInput);
  const parsedHours = Number(dailyHoursInput);
  const parsedGoal = Number(monthlyProfitGoalInput);
  const parsedPriceVal = Number(plannedPrice);
  const missingStep3: string[] = [];
  if (
    capitalInput.trim() === "" ||
    !Number.isFinite(parsedCapital) ||
    parsedCapital < 500
  ) {
    missingStep3.push("starting capital (₹500+)");
  }
  if (
    dailyHoursInput.trim() === "" ||
    !Number.isFinite(parsedHours) ||
    parsedHours < 0.5 ||
    parsedHours > 16
  ) {
    missingStep3.push("daily hours");
  }
  if (
    monthlyProfitGoalInput.trim() === "" ||
    !Number.isFinite(parsedGoal) ||
    parsedGoal < 1000
  ) {
    missingStep3.push("profit goal (₹1,000+)");
  }
  if (
    plannedPrice.trim() !== "" &&
    (!Number.isFinite(parsedPriceVal) || parsedPriceVal < 10)
  ) {
    missingStep3.push("valid price (₹10+)");
  }
  if (existingAssets.length === 0) {
    missingStep3.push("assets owned (or 'Nothing yet')");
  }

  const missingStep4: string[] = [];
  if (!stateName.trim()) missingStep4.push("state / UT");
  if (!city.trim()) missingStep4.push("city / town");
  if (!currentStage) missingStep4.push("current stage");
  if (!biggestBottleneck.trim()) missingStep4.push("biggest bottleneck");
  if (whatsapp.replace(/\D/g, "").length < 10) {
    missingStep4.push("10-digit WhatsApp number");
  }

  const canProceedStep1 = missingStep1.length === 0;
  const canProceedStep2 = missingStep2.length === 0;
  const canProceedStep3 = missingStep3.length === 0;
  const canProceedStep4 = missingStep4.length === 0;
  const allStepsValid =
    canProceedStep1 && canProceedStep2 && canProceedStep3 && canProceedStep4;

  const currentMissing =
    step === 1
      ? missingStep1
      : step === 2
        ? missingStep2
        : step === 3
          ? missingStep3
          : step === 4
            ? missingStep4
            : [];

  const bpStats = blueprint
    ? (() => {
        const { sellingPrice, variableCost, fixedDailyCost, gstCategory } =
          blueprint.unitEconomics;
        const margin = sellingPrice - variableCost;
        const marginPct =
          sellingPrice > 0 ? Math.round((margin / sellingPrice) * 100) : 0;
        const goal = blueprint.monthlyProfitGoal || 10000;
        const dailyOrders =
          margin > 0 ? Math.ceil((goal / 30 + fixedDailyCost) / margin) : 0;
        const dailyNet =
          margin > 0 ? dailyOrders * margin - fixedDailyCost : margin;
        const totalLeanCapEx = blueprint.capExSwaps.reduce(
          (acc, s) => acc + Math.max(0, s.leanCost),
          0
        );
        const paybackDays =
          margin <= 0
            ? -1 // Loss-making / zero margin: unrecoverable even with ₹0 lean setup
            : totalLeanCapEx <= 0
              ? 0
              : dailyNet > 0
                ? Math.ceil(totalLeanCapEx / dailyNet)
                : -1;
        const annualTurnover =
          dailyOrders > 0 ? dailyOrders * sellingPrice * 360 : 0;
        const gst = evaluateGstEligibility({
          stateName: blueprint.stateName,
          supplyType: gstCategory,
          aggregateTurnover: annualTurnover,
          interStateSupply: Boolean(blueprint.gstProfile?.interStateSupply),
          sellsViaEcommerce: Boolean(blueprint.gstProfile?.sellsViaEcommerce),
          hasEcoEnrolment: Boolean(blueprint.gstProfile?.hasEcoEnrolment),
          excludedGoods: Boolean(blueprint.gstProfile?.excludedGoods),
          reverseChargeOrAgent: Boolean(
            blueprint.gstProfile?.reverseChargeOrAgent
          ),
        });
        return {
          margin,
          marginPct,
          goal,
          dailyOrders,
          paybackDays,
          totalLeanCapEx,
          gst,
        };
      })()
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#040B18]/75 backdrop-blur-sm no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-[#08130E]/95 backdrop-blur-xl border border-[#194230] shadow-2xl overflow-hidden animate-enter">
        {/* Progress Header */}
        <div className="px-6 py-4 bg-gradient-to-br from-[#0B241A] via-[#081711] to-[#07110D] text-white border-b border-[#1E523B] flex items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#FCD34D] font-mono tabular-nums">
              Step {step} of 5
            </p>
            <h2
              id="onboarding-title"
              className="font-display text-xl font-extrabold mt-0.5"
            >
              {stepHeading}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close wizard"
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Clickable Stepper Bar */}
        <div className="px-6 py-2.5 bg-[#06100C] border-b border-[#194230] flex items-center gap-2 overflow-x-auto">
          {STEP_LABELS.map((label, idx) => {
            const n = (idx + 1) as 1 | 2 | 3 | 4 | 5;
            const active = n === step;
            const done = n < step;
            const clickable =
              n < step || (n === 5 && Boolean(blueprint) && allStepsValid);
            return (
              <button
                key={label}
                type="button"
                disabled={!clickable}
                onClick={() => clickable && setStep(n)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-mono whitespace-nowrap transition-colors ${
                  active
                    ? "bg-[#00E676] text-[#020504] font-bold shadow-[0_0_10px_rgba(0,230,118,0.45)]"
                    : done
                      ? "bg-[#0C1F17] text-[#4ADE80] hover:bg-[#133627] cursor-pointer"
                      : "text-slate-500"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Progress Bar */}
        <div className="h-1 bg-[#113022] flex">
          <div
            className="h-full bg-[#D97706] transition-all duration-300"
            style={{ width: `${(step / 5) * 100}%` }}
          />
        </div>

        {/* Body */}
        <div className="p-6 max-h-[66vh] overflow-y-auto">
          {/* STEP 1: IDEA */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <p className="text-sm text-slate-300 mb-2">
                  {t.step1Sub} <span className="text-[#FBBF24]">*</span>
                </p>
                <textarea
                  rows={3}
                  value={ideaText}
                  onChange={(e) => setIdeaText(e.target.value)}
                  placeholder={t.step1Placeholder}
                  className="w-full p-3.5 rounded-xl bg-[#0C1F17]/90 border border-[#1D4F39] text-slate-100 text-sm placeholder:text-slate-500 focus:outline-none focus:border-[#00E676]"
                />
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handleVoiceCapture}
                    className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      listening
                        ? "bg-[#F59E0B]/20 text-[#FCD34D] border-[#F59E0B]"
                        : "bg-[#0C1F17] text-white border-[#1D4F39] hover:border-[#00E676]"
                    }`}
                  >
                    {listening ? (
                      <MicOff className="w-3.5 h-3.5" />
                    ) : (
                      <Mic className="w-3.5 h-3.5" />
                    )}
                    {listening
                      ? LANG_PACKS[lang].listeningLabel
                      : `${LANG_PACKS[lang].listenLabel} (${LANG_PACKS[lang].speechLocale})`}
                  </button>
                  <div className="flex flex-wrap gap-2">
                    {SAMPLE_IDEAS.slice(0, 3).map((s) => (
                      <button
                        key={s.label}
                        type="button"
                        onClick={() => {
                          setIdeaText(s.label);
                          handleCategoryChange(s.category);
                        }}
                        className="text-[11px] text-slate-400 hover:text-[#4ADE80] underline underline-offset-4 cursor-pointer"
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
                {voiceNote && (
                  <p className="mt-1.5 text-xs text-[#FBBF24]">{voiceNote}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-100 mb-2">
                  What main problem does it solve?{" "}
                  <span className="text-[#FBBF24]">*</span>{" "}
                  <span className="text-slate-400 font-normal">
                    (sharpens your pitch & QR headline)
                  </span>
                </label>
                <div className="flex flex-wrap gap-2 mb-2.5">
                  {PROBLEM_CHIPS.map((chip) => {
                    const active = problemSolved === chip;
                    return (
                      <button
                        key={chip}
                        type="button"
                        onClick={() =>
                          setProblemSolved(active ? "" : chip)
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                          active
                            ? "bg-[#00E676]/20 text-[#4ADE80] border-[#00E676]"
                            : "bg-[#0C1F17]/80 text-slate-300 border-[#1D4F39] hover:border-[#00E676]/60"
                        }`}
                      >
                        {chip}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={problemSolved}
                  onChange={(e) => setProblemSolved(e.target.value)}
                  placeholder="e.g., High-protein breakfast under ₹90 delivered before 9 AM"
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[#0C1F17]/90 border border-[#1D4F39] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#00E676]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-100 mb-2">
                  Venture category <span className="text-[#FBBF24]">*</span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(Object.keys(CATEGORY_LABELS) as VentureCategory[]).map(
                    (k) => {
                      const active = category === k;
                      return (
                        <button
                          key={k}
                          type="button"
                          onClick={() => handleCategoryChange(k)}
                          className={`px-3 py-2.5 rounded-lg text-xs font-medium border text-left transition-colors cursor-pointer ${
                            active
                              ? "bg-[#F59E0B]/20 text-[#FCD34D] border-[#F59E0B]"
                              : "bg-[#0C1F17]/80 text-slate-300 border-[#1D4F39] hover:border-[#00E676]/60"
                          }`}
                        >
                          {CATEGORY_LABELS[k]}
                        </button>
                      );
                    }
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: BUYERS & CHANNELS */}
          {step === 2 && (
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-semibold text-slate-100 mb-2">
                  Who is your primary buyer?{" "}
                  <span className="text-[#FBBF24]">*</span>
                </label>
                <div className="flex flex-wrap gap-2 mb-2.5">
                  {CUSTOMER_CHIPS.map((chip) => {
                    const active = targetCustomer === chip;
                    return (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => setTargetCustomer(active ? "" : chip)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                          active
                            ? "bg-[#00E676]/20 text-[#4ADE80] border-[#00E676]"
                            : "bg-[#0C1F17]/80 text-slate-300 border-[#1D4F39] hover:border-[#00E676]/60"
                        }`}
                      >
                        {chip}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={targetCustomer}
                  onChange={(e) => setTargetCustomer(e.target.value)}
                  placeholder="Or describe your buyer (e.g., B.Tech hostelers near MNIT)"
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[#0C1F17]/90 border border-[#1D4F39] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#00E676]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-100 mb-2">
                  How will you sell? <span className="text-[#FBBF24]">*</span>{" "}
                  <span className="text-slate-400 font-normal">
                    (pick all that apply — used for GST & launch plan)
                  </span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {CHANNEL_CHIPS.map((ch) => {
                    const active = salesChannels.includes(ch.id);
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => toggleChannel(ch.id)}
                        className={`px-3.5 py-2.5 rounded-lg border text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                          active
                            ? "bg-[#00E676]/20 text-white border-[#00E676]"
                            : "bg-[#0C1F17]/80 text-slate-300 border-[#1D4F39] hover:border-[#00E676]/60"
                        }`}
                      >
                        <div>
                          <p className="text-xs font-semibold">{ch.id}</p>
                          <p className="text-[11px] text-slate-400">{ch.hint}</p>
                        </div>
                        {active && (
                          <Check className="w-4 h-4 text-[#4ADE80] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <label className="block text-xs font-semibold text-slate-100 mb-2">
                    Supply type (for GST eligibility){" "}
                    <span className="text-[#FBBF24]">*</span>
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(["goods", "services", "mixed"] as SupplyType[]).map(
                      (st) => {
                        const active = supplyType === st;
                        return (
                          <button
                            key={st}
                            type="button"
                            onClick={() => {
                              setSupplyType(st);
                              setSupplyManual(true);
                            }}
                            className={`px-2 py-2 rounded-lg text-xs font-medium capitalize border transition-colors cursor-pointer ${
                              active
                                ? "bg-[#F59E0B]/20 text-[#FCD34D] border-[#F59E0B]"
                                : "bg-[#0C1F17]/80 text-slate-300 border-[#1D4F39] hover:border-[#00E676]/60"
                            }`}
                          >
                            {st}
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>

                {supplyType !== "" && supplyType !== "services" && (
                  <label className="flex items-start gap-2.5 p-3 rounded-lg bg-[#0C1F17]/80 border border-[#1D4F39] cursor-pointer text-xs text-slate-200 mt-5 sm:mt-0">
                    <input
                      type="checkbox"
                      checked={excludedGoods}
                      onChange={(e) => setExcludedGoods(e.target.checked)}
                      className="mt-0.5 accent-[#F59E0B]"
                    />
                    <span>
                      Selling excluded goods?{" "}
                      <span className="block text-[11px] text-slate-400">
                        Ice cream, tobacco, pan masala, bricks/tiles (₹20L cap)
                      </span>
                    </span>
                  </label>
                )}
              </div>
            </div>
          )}

          {/* STEP 3: MONEY, GOAL & ASSETS */}
          {step === 3 && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="flex items-center justify-between text-xs font-semibold text-slate-100 mb-2">
                    <span>
                      Starting Capital (₹){" "}
                      <span className="text-[#FBBF24]">*</span>
                    </span>
                    <span className="font-mono font-semibold text-[#4ADE80] tabular-nums">
                      {capitalInput.trim() && Number(capitalInput) > 0
                        ? `₹${Number(capitalInput).toLocaleString("en-IN")}`
                        : "Enter amount"}
                    </span>
                  </label>
                  <input
                    type="number"
                    min={500}
                    max={500000}
                    step={500}
                    value={capitalInput}
                    onChange={(e) => setCapitalInput(e.target.value)}
                    placeholder="e.g., 5000"
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm font-mono bg-[#0C1F17]/90 border border-[#1D4F39] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#00E676]"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {[2000, 5000, 10000, 25000].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setCapitalInput(String(amt))}
                        className={`px-2 py-1 rounded text-[11px] font-mono border transition-colors cursor-pointer tabular-nums ${
                          capitalInput === String(amt)
                            ? "bg-[#00E676]/20 text-[#4ADE80] border-[#00E676]"
                            : "bg-[#0C1F17]/60 text-slate-400 border-[#1D4F39] hover:text-white"
                        }`}
                      >
                        ₹{amt.toLocaleString("en-IN")}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="flex items-center justify-between text-xs font-semibold text-slate-100 mb-2">
                    <span>
                      Daily Hours Available{" "}
                      <span className="text-[#FBBF24]">*</span>
                    </span>
                    <span className="font-mono font-semibold text-[#FCD34D] tabular-nums">
                      {dailyHoursInput.trim() && Number(dailyHoursInput) > 0
                        ? `${dailyHoursInput} hrs / day`
                        : "Enter hours"}
                    </span>
                  </label>
                  <input
                    type="number"
                    min={0.5}
                    max={16}
                    step={0.5}
                    value={dailyHoursInput}
                    onChange={(e) => setDailyHoursInput(e.target.value)}
                    placeholder="e.g., 2"
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm font-mono bg-[#0C1F17]/90 border border-[#1D4F39] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#00E676]"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {[1, 2, 4, 8].map((hrs) => (
                      <button
                        key={hrs}
                        type="button"
                        onClick={() => setDailyHoursInput(String(hrs))}
                        className={`px-2.5 py-1 rounded text-[11px] font-mono border transition-colors cursor-pointer tabular-nums ${
                          dailyHoursInput === String(hrs)
                            ? "bg-[#F59E0B]/20 text-[#FCD34D] border-[#F59E0B]"
                            : "bg-[#0C1F17]/60 text-slate-400 border-[#1D4F39] hover:text-white"
                        }`}
                      >
                        {hrs} hr{hrs > 1 ? "s" : ""}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-100 mb-2">
                  Target monthly profit goal (₹){" "}
                  <span className="text-[#FBBF24]">*</span>
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {PROFIT_GOALS.map((g) => {
                    const active = monthlyProfitGoalInput === String(g);
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setMonthlyProfitGoalInput(String(g))}
                        className={`px-3.5 py-2 rounded-lg text-xs font-mono font-semibold border transition-colors cursor-pointer tabular-nums ${
                          active
                            ? "bg-[#F59E0B]/20 text-[#FCD34D] border-[#F59E0B]"
                            : "bg-[#0C1F17]/80 text-slate-300 border-[#1D4F39] hover:border-[#00E676]/60"
                        }`}
                      >
                        ₹{g.toLocaleString("en-IN")}/mo
                      </button>
                    );
                  })}
                  <input
                    type="number"
                    min={1000}
                    step={1000}
                    value={monthlyProfitGoalInput}
                    onChange={(e) => setMonthlyProfitGoalInput(e.target.value)}
                    placeholder="Custom"
                    aria-label="Custom monthly profit goal"
                    className="w-28 px-3 py-2 rounded-lg text-xs font-mono bg-[#0C1F17]/90 border border-[#1D4F39] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#00E676]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-100 mb-1.5">
                  Planned selling price per unit (₹){" "}
                  <span className="text-slate-400 font-normal">
                    (optional — leave blank to auto-suggest)
                  </span>
                </label>
                <input
                  type="number"
                  min={10}
                  value={plannedPrice}
                  onChange={(e) => setPlannedPrice(e.target.value)}
                  placeholder="e.g., 85, 299, 499"
                  className="w-full sm:w-56 px-3.5 py-2.5 rounded-lg text-sm font-mono bg-[#0C1F17]/90 border border-[#1D4F39] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#00E676]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-100 mb-2">
                  Assets you already own{" "}
                  <span className="text-[#FBBF24]">*</span>{" "}
                  <span className="text-slate-400 font-normal">
                    (pick at least one or &quot;Nothing yet&quot;)
                  </span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {ASSET_CHIPS.map((asset) => {
                    const active = existingAssets.includes(asset);
                    return (
                      <button
                        key={asset}
                        type="button"
                        onClick={() => toggleAsset(asset)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                          active
                            ? "bg-[#00E676]/20 text-[#4ADE80] border-[#00E676]"
                            : "bg-[#0C1F17]/80 text-slate-300 border-[#1D4F39] hover:border-[#00E676]/60"
                        }`}
                      >
                        {asset}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: LOCATION, STAGE & BOTTLENECK */}
          {step === 4 && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-100 mb-1.5">
                    State / UT <span className="text-[#FBBF24]">*</span>{" "}
                    <span className="text-slate-400 font-normal">
                      (for exact GST rules)
                    </span>
                  </label>
                  <select
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[#0C1F17]/90 border border-[#1D4F39] text-slate-100 focus:outline-none focus:border-[#00E676]"
                  >
                    <option value="" className="bg-[#08130E] text-slate-400">
                      Select your state / UT
                    </option>
                    {ALL_INDIAN_STATES_UTS.map((st) => (
                      <option
                        key={st}
                        value={st}
                        className="bg-[#08130E] text-slate-100"
                      >
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-100 mb-1.5">
                    City / Town <span className="text-[#FBBF24]">*</span>
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Enter your city or town"
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[#0C1F17]/90 border border-[#1D4F39] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#00E676]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-100 mb-2">
                  Where are you right now?{" "}
                  <span className="text-[#FBBF24]">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {STAGE_OPTIONS.map((opt) => {
                    const active = currentStage === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setCurrentStage(opt.id)}
                        className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                          active
                            ? "bg-[#F59E0B]/15 border-[#F59E0B] text-white"
                            : "bg-[#0C1F17]/80 border-[#1D4F39] text-slate-300 hover:border-[#00E676]/60"
                        }`}
                      >
                        <p className="text-xs font-bold">{opt.title}</p>
                        <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                          {opt.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-100 mb-2">
                  What feels like your biggest bottleneck?{" "}
                  <span className="text-[#FBBF24]">*</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {BOTTLENECK_CHIPS.map((b) => {
                    const active = biggestBottleneck === b;
                    return (
                      <button
                        key={b}
                        type="button"
                        onClick={() => setBiggestBottleneck(active ? "" : b)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                          active
                            ? "bg-[#00E676]/20 text-[#4ADE80] border-[#00E676]"
                            : "bg-[#0C1F17]/80 text-slate-300 border-[#1D4F39] hover:border-[#00E676]/60"
                        }`}
                      >
                        {b}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-100 mb-1.5">
                  WhatsApp Number (for Campus Beta QR Poster){" "}
                  <span className="text-[#FBBF24]">*</span>
                </label>
                <input
                  type="tel"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="+91 XXXXX XXXXX"
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm font-mono bg-[#0C1F17]/90 border border-[#1D4F39] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#00E676]"
                />
              </div>
            </div>
          )}

          {/* STEP 5: BLUEPRINT PREVIEW */}
          {step === 5 && blueprint && bpStats && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                <span>{t.step3Sub}</span>
                <span className="font-mono text-[#4ADE80] shrink-0">
                  {generationMode === "live"
                    ? "Generated via live AI"
                    : "Smart offline template"}
                </span>
              </div>

              {bpStats.margin <= 0 && (
                <div
                  role="alert"
                  className={`p-3.5 rounded-xl border flex items-start gap-2.5 text-xs leading-relaxed ${
                    bpStats.margin < 0
                      ? "bg-red-950/60 border-red-500/60 text-red-100"
                      : "bg-amber-950/50 border-[#F59E0B]/60 text-amber-100"
                  }`}
                >
                  <AlertTriangle
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      bpStats.margin < 0 ? "text-red-300" : "text-[#FBBF24]"
                    }`}
                  />
                  <div>
                    <p className="font-bold">
                      {bpStats.margin < 0
                        ? `Loss-Making Business: -₹${Math.abs(bpStats.margin)} per unit (${bpStats.marginPct}%)`
                        : "Zero-Margin Business: ₹0 profit per unit (break-even only)"}
                    </p>
                    <p className="opacity-90 mt-0.5">
                      Selling price (₹{blueprint.unitEconomics.sellingPrice}) is{" "}
                      {bpStats.margin < 0 ? "below" : "equal to"} variable cost
                      (₹{blueprint.unitEconomics.variableCost}). This negative
                      margin is preserved — go back to raise your price or lower
                      cost before launching.
                    </p>
                  </div>
                </div>
              )}

              <div className="p-4 rounded-xl bg-[#0C1F17]/90 border border-[#1D4F39] space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-extrabold text-[#4ADE80]">
                      {blueprint.ideaTitle}
                    </h3>
                    <p className="text-xs text-slate-300 mt-0.5">
                      {blueprint.betaHeadline}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
                    <div>
                      <span className="block text-slate-400">Price</span>
                      <span className="text-[#4ADE80] font-semibold">
                        ₹{blueprint.unitEconomics.sellingPrice}
                      </span>
                    </div>
                    <div>
                      <span className="block text-slate-400">Cost</span>
                      <span className="text-slate-100 font-semibold">
                        ₹{blueprint.unitEconomics.variableCost}
                      </span>
                    </div>
                    <div>
                      <span className="block text-slate-400">Margin</span>
                      <span
                        className={`font-semibold ${
                          bpStats.margin <= 0
                            ? "text-red-300"
                            : "text-[#FBBF24]"
                        }`}
                      >
                        {bpStats.margin < 0
                          ? `-₹${Math.abs(bpStats.margin)}`
                          : `₹${bpStats.margin}`}{" "}
                        ({bpStats.marginPct}%)
                      </span>
                    </div>
                  </div>
                </div>

                {/* Discovery Summary Row */}
                <div className="pt-2.5 border-t border-[#143325] flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-300">
                  <span>
                    Buyer:{" "}
                    <strong className="text-white">
                      {blueprint.targetCustomer || "Local campus buyers"}
                    </strong>
                  </span>
                  <span>
                    Stage:{" "}
                    <strong className="text-white capitalize">
                      {(blueprint.currentStage || "idea").replace("_", " ")}
                    </strong>
                  </span>
                  <span>
                    Goal:{" "}
                    <strong className="text-[#FCD34D] font-mono tabular-nums">
                      ₹{bpStats.goal.toLocaleString("en-IN")}/mo
                    </strong>
                  </span>
                  {blueprint.existingAssets &&
                    blueprint.existingAssets.length > 0 && (
                      <span>
                        Reusing:{" "}
                        <strong className="text-emerald-300">
                          {blueprint.existingAssets.join(", ")}
                        </strong>
                      </span>
                    )}
                </div>
              </div>

              {/* Target & Payback + Conditional GST Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-[#0C1F17]/80 border border-[#1D4F39]">
                  <p className="text-slate-400">
                    For ₹{bpStats.goal.toLocaleString("en-IN")}/mo profit
                  </p>
                  <p
                    className={`mt-1 font-mono text-base font-semibold tabular-nums ${
                      bpStats.margin <= 0 ? "text-red-300" : "text-white"
                    }`}
                  >
                    {bpStats.margin > 0
                      ? `${bpStats.dailyOrders} orders / day`
                      : bpStats.margin < 0
                        ? "Loss-Making"
                        : "Zero Margin"}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                    {bpStats.margin < 0
                      ? "Unrecoverable loss on every sale"
                      : bpStats.paybackDays === -1
                        ? "Unrecoverable while margin ≤ 0"
                        : bpStats.paybackDays === 0
                          ? "Payback: Instant (₹0 lean setup)"
                          : `Setup payback ~${bpStats.paybackDays} days`}
                  </p>
                </div>

                <div
                  className={`p-3.5 rounded-xl border ${
                    bpStats.gst.status === "LIKELY_REQUIRED"
                      ? "bg-red-950/40 border-red-500/40"
                      : bpStats.gst.status === "VERIFY_REQUIRED" ||
                          bpStats.gst.status === "APPROACHING"
                        ? "bg-amber-950/35 border-[#F59E0B]/40"
                        : "bg-[#0C1F17]/80 border-[#1D4F39]"
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-slate-300">
                    {bpStats.gst.status === "LIKELY_REQUIRED" ||
                    bpStats.gst.status === "VERIFY_REQUIRED" ? (
                      <ShieldAlert className="w-3.5 h-3.5 text-[#FBBF24]" />
                    ) : (
                      <ShieldCheck className="w-3.5 h-3.5 text-[#4ADE80]" />
                    )}
                    <span>GST Check ({blueprint.stateName})</span>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-white">
                    {bpStats.gst.headline}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {bpStats.gst.thresholdLabel} · Review triggers in Grants tab
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#4ADE80] mb-2">
                  Lean CapEx Asset Swaps
                </p>
                <div className="divide-y divide-[#143325] rounded-xl bg-[#0C1F17]/90 border border-[#1D4F39]">
                  {blueprint.capExSwaps.map((s) => (
                    <div
                      key={s.id}
                      className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <p className="font-medium text-slate-100">
                          {s.item} →{" "}
                          <span className="text-[#4ADE80]">{s.leanOption}</span>
                        </p>
                        <p className="text-slate-400 mt-0.5">{s.note}</p>
                      </div>
                      <div className="font-mono tabular-nums shrink-0 text-right">
                        <span className="line-through text-slate-500 mr-2">
                          ₹{s.traditionalCost.toLocaleString("en-IN")}
                        </span>
                        <span
                          className={`font-semibold ${
                            s.leanCost === 0
                              ? "text-emerald-300"
                              : "text-[#4ADE80]"
                          }`}
                        >
                          {s.leanCost === 0
                            ? "₹0 (Owned)"
                            : `₹${s.leanCost.toLocaleString("en-IN")}`}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#1A2945] border border-[#F59E0B]/40 text-xs text-slate-100">
                <p className="font-semibold text-[#FBBF24] mb-1">
                  Starter WhatsApp Broadcast
                </p>
                <p className="leading-relaxed">{blueprint.starterWhatsApp}</p>
              </div>
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="px-6 py-4 bg-[#06100C] border-t border-[#173A2A] flex items-center justify-between gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={() =>
                setStep((s) => Math.max(1, s - 1) as 1 | 2 | 3 | 4 | 5)
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-[#4ADE80] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {t.back}
            </button>
          ) : (
            <span />
          )}

          {currentMissing.length > 0 ? (
            <p className="text-[11px] text-[#FCD34D] text-center flex-1 leading-tight">
              Required: {currentMissing.join(" · ")}
            </p>
          ) : (
            <span className="flex-1" />
          )}

          {step === 1 && (
            <button
              type="button"
              disabled={!canProceedStep1}
              onClick={() => {
                if (canProceedStep1) setStep(2);
              }}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-xs font-semibold bg-gradient-to-br from-[#0B241A] via-[#081711] to-[#07110D] text-white border border-[#1E523B] hover:border-[#00E676] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
            >
              {t.next}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}

          {step === 2 && (
            <button
              type="button"
              disabled={!canProceedStep2}
              onClick={() => {
                if (canProceedStep2) setStep(3);
              }}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-xs font-semibold bg-gradient-to-br from-[#0B241A] via-[#081711] to-[#07110D] text-white border border-[#1E523B] hover:border-[#00E676] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
            >
              {t.next}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}

          {step === 3 && (
            <button
              type="button"
              disabled={!canProceedStep3}
              onClick={() => {
                if (canProceedStep3) setStep(4);
              }}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-xs font-semibold bg-gradient-to-br from-[#0B241A] via-[#081711] to-[#07110D] text-white border border-[#1E523B] hover:border-[#00E676] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
            >
              {t.next}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}

          {step === 4 && (
            <button
              type="button"
              disabled={generating || !allStepsValid}
              onClick={() => {
                if (allStepsValid) handleGenerateBlueprint();
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold bg-[#D97706] text-white hover:bg-[#B45309] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
            >
              {generating && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
              {t.generate}
            </button>
          )}

          {step === 5 && blueprint && (
            <button
              type="button"
              onClick={() => onComplete(blueprint)}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-xs font-semibold bg-[#D97706] text-white hover:bg-[#B45309] transition-colors cursor-pointer shrink-0"
            >
              <Check className="w-3.5 h-3.5" />
              {t.launch}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
