import {
  BetaTester,
  ChatMessage,
  FounderProfile,
  LangCode,
  PipelineTrace,
} from "../types/b2b";
import {
  DEFAULT_GST_FLAGS,
  evaluateGstEligibility,
  GstAssessment,
  GstEligibilityStatus,
} from "./gst";
import { detectLanguage } from "./i18n";
import { retrieveRagChunks } from "./ragData";

export interface JevComputedStats {
  marginPerUnit: number;
  marginPct: number;
  isLossMaking: boolean;
  isBreakEvenOnly: boolean;
  lossPerUnit: number;
  workingCapital: number;
  affordableUnits: number;
  profitGoal: number;
  dailyOrdersFor10k: number;
  dailyNetAt10k: number;
  paybackDays: number;
  gstThresholdRupees: number | null;
  gstLabel: string;
  projectedAnnualTurnover: number;
  gstStatus: GstEligibilityStatus;
  gstAssessment: GstAssessment;
  totalCapExLean: number;
  totalCapExSaved: number;
}

const DAYS_PER_MONTH = 30;
const OPERATING_DAYS_PER_YEAR = 360;

export function computeJevUnitStats(profile: FounderProfile): JevComputedStats {
  const { sellingPrice, variableCost, fixedDailyCost, gstCategory } =
    profile.unitEconomics;
  const marginPerUnit = sellingPrice - variableCost;
  const marginPct =
    sellingPrice > 0 ? Math.round((marginPerUnit / sellingPrice) * 100) : 0;
  const isLossMaking = marginPerUnit < 0;
  const isBreakEvenOnly = marginPerUnit === 0;
  const lossPerUnit = isLossMaking ? Math.abs(marginPerUnit) : 0;

  const totalCapExLean = profile.capExSwaps.reduce(
    (a, s) => a + Math.max(0, s.leanCost),
    0
  );
  const totalCapExSaved = profile.capExSwaps.reduce(
    (a, s) => a + Math.max(0, s.traditionalCost - s.leanCost),
    0
  );
  const workingCapital = Math.max(0, profile.capital - totalCapExLean);
  const affordableUnits =
    variableCost > 0 ? Math.floor(workingCapital / variableCost) : 0;

  const profitGoal = Math.max(1000, Math.round(profile.monthlyProfitGoal || 10000));
  const dailyOrdersFor10k =
    marginPerUnit > 0
      ? Math.ceil((profitGoal / DAYS_PER_MONTH + fixedDailyCost) / marginPerUnit)
      : 0;
  const dailyNetAt10k =
    marginPerUnit > 0
      ? dailyOrdersFor10k * marginPerUnit - fixedDailyCost
      : marginPerUnit;

  const paybackDays =
    marginPerUnit <= 0
      ? -1 // Unrecoverable / loss-making while unit margin <= 0 (even at ₹0 CapEx)
      : totalCapExLean <= 0
        ? 0
        : dailyNetAt10k > 0
          ? Math.ceil(totalCapExLean / dailyNetAt10k)
          : -1;

  const projectedAnnualTurnover =
    dailyOrdersFor10k > 0
      ? dailyOrdersFor10k * sellingPrice * OPERATING_DAYS_PER_YEAR
      : 0;

  const gstFlags = profile.gstProfile || DEFAULT_GST_FLAGS;
  const gstAssessment = evaluateGstEligibility({
    stateName: profile.stateName || "Rajasthan",
    supplyType: gstCategory,
    aggregateTurnover: projectedAnnualTurnover,
    ...gstFlags,
  });

  return {
    marginPerUnit,
    marginPct,
    isLossMaking,
    isBreakEvenOnly,
    lossPerUnit,
    workingCapital,
    affordableUnits,
    profitGoal,
    dailyOrdersFor10k,
    dailyNetAt10k,
    paybackDays,
    gstThresholdRupees: gstAssessment.applicableThreshold,
    gstLabel: gstAssessment.thresholdLabel,
    projectedAnnualTurnover,
    gstStatus: gstAssessment.status,
    gstAssessment,
    totalCapExLean,
    totalCapExSaved,
  };
}

export function diagnoseFunnelBottleneck(
  scans: number,
  interested: number,
  paid: number,
  repeat: number
): { stage: string; diagnosis: string; fix: string } {
  const interestRate = scans > 0 ? interested / scans : 0;
  const paidRate = interested > 0 ? paid / interested : 0;
  const repeatRate = paid > 0 ? repeat / paid : 0;

  if (scans === 0 && interested === 0 && paid === 0 && repeat === 0) {
    return {
      stage: "No Beta Data Yet",
      diagnosis: "Your funnel is initialized to zero. No scans, leads, or orders recorded yet.",
      fix: "Print the A4 Campus Beta Poster, share your WhatsApp broadcast, or add your first beta tester below.",
    };
  }
  if (scans < 15) {
    return {
      stage: "Top of Funnel (QR Visibility)",
      diagnosis: "Low scan volume — not enough campus eyes seeing your offer yet.",
      fix: "Print the A4 Campus Beta Poster and place it near mess exits, library stairs, and hostel boards.",
    };
  }
  if (interestRate < 0.35) {
    return {
      stage: "Poster → Interested",
      diagnosis: `Only ${Math.round(interestRate * 100)}% of scanners showed interest. Headline or price hook feels weak.`,
      fix: "Sharpen the beta headline around a crisp outcome (time saved, protein, price) and highlight 'Limited 25 Spots'.",
    };
  }
  if (paidRate < 0.45) {
    return {
      stage: "Interested → Paid Trial",
      diagnosis: `${Math.round(paidRate * 100)}% conversion to paid. Buyers may hesitate on portion size or payment friction.`,
      fix: "Test a smaller trial pack or instant UPI QR link in your WhatsApp follow-up [RAG:UPI-ZERO].",
    };
  }
  if (repeatRate < 0.25) {
    return {
      stage: "Paid → Repeat Order",
      diagnosis: `Repeat rate is ${Math.round(repeatRate * 100)}% (below 25% PMF target [RAG:PMF-40]).`,
      fix: "Message the last 5 buyers on WhatsApp asking what single tweak would make them reorder weekly.",
    };
  }
  return {
    stage: "Strong Early PMF Signal",
    diagnosis: `Healthy funnel (${Math.round(repeatRate * 100)}% repeat rate [RAG:PMF-40]). Ready to expand radius.`,
    fix: "Document UPI receipts and start your free Udyam registration for Mudra Shishu readiness [RAG:UDYAM-FREE].",
  };
}

function classifyLocalRule(message: string): {
  isJevOnly: boolean;
  rule: string;
} {
  const lower = message.toLowerCase();
  if (/\b(gst|tax|turnover|लिट|लिमिट|வரி|কর)\b/.test(lower)) {
    return { isJevOnly: true, rule: "RULE_GST_THRESHOLD_CHECK" };
  }
  if (/\b(afford|units|kitne unit|பண்ண முடியும்|কতগুলো unit)\b/.test(lower)) {
    return { isJevOnly: true, rule: "RULE_AFFORDABLE_UNITS" };
  }
  if (
    /\b(10,?000|10k|daily target|profit target|தினசரி இலக்கு|দৈনিক টার্গেট)\b/.test(
      lower
    )
  ) {
    return { isJevOnly: true, rule: "RULE_DAILY_TARGET_10K" };
  }
  if (/\b(payback|recover|break.?even|திரும்பப் பெறும்|পে-ব্যাক|कितने दिन)\b/.test(lower)) {
    return { isJevOnly: true, rule: "RULE_PAYBACK_PERIOD_DAYS" };
  }
  return { isJevOnly: false, rule: "RULE_OPEN_STRATEGY_TO_GEMMA4" };
}

function formatJevOnlyReply(
  rule: string,
  stats: JevComputedStats,
  profile: FounderProfile,
  lang: LangCode
): string {
  const fmt = (n: number) => {
    const rounded = Math.round(n);
    return rounded < 0
      ? `-₹${Math.abs(rounded).toLocaleString("en-IN")}`
      : `₹${rounded.toLocaleString("en-IN")}`;
  };

  if (rule === "RULE_GST_THRESHOLD_CHECK") {
    const a = stats.gstAssessment;
    const state = profile.stateName || "your state";
    const refTags = Array.from(new Set(a.references.map((r) => r.id))).join(" ");
    const caveats =
      "GST depends on state, PAN-wide aggregate turnover, supply type (goods/services/mixed), inter-state sales, e-commerce, and Section 24 compulsory rules (Notif. 10/2019-CT, 7 Mar 2019; Notif. 10/2017-IT, 13 Oct 2017; Notif. 34/2023-CT, 31 Jul 2023). Confirm on gst.gov.in or with a CA.";

    if (lang === "hi") {
      return `**GST Eligibility Check (${a.headline})**: ${state} में ${profile.unitEconomics.gstCategory} के लिए लागू सीमा **${a.thresholdLabel}** है ${refTags}। अनुमानित सालाना टर्नओवर ${fmt(stats.projectedAnnualTurnover)} है। ध्यान दें: अंतर-राज्य बिक्री, ई-कॉमर्स, मिश्रित सप्लाई या Section 24 नियम लागू होने पर कम टर्नओवर में भी GST अनिवार्य हो सकता है — कृपया **Grants** टैब का GST Checker चेक करें या CA से पुष्टि करें।`;
    }
    if (lang === "ta") {
      return `**GST தகுதி சரிபார்ப்பு (${a.headline})**: ${state}-ல் ${profile.unitEconomics.gstCategory} வரம்பு **${a.thresholdLabel}** ${refTags}. கணிப்பு: ${fmt(stats.projectedAnnualTurnover)}/ஆண்டு. மாநிலம் கடந்த விற்பனை, e-commerce அல்லது Section 24 விதிகள் இருந்தால் குறைந்த விற்பனையிலும் GST கட்டாயம் ஆகலாம். **Grants** பக்கத்தில் உள்ள GST Checker-ஐ சரிபார்க்கவும்.`;
    }
    if (lang === "bn") {
      return `**GST যোগ্যতা চেক (${a.headline})**: ${state}-এ ${profile.unitEconomics.gstCategory} সীমা **${a.thresholdLabel}** ${refTags}। আনুমানিক বার্ষিক টার্নওভার ${fmt(stats.projectedAnnualTurnover)}। আন্তঃরাজ্য বিক্রয়, ই-কমার্স বা Section 24 প্রযোজ্য হলে কম বিক্রিতেও GST বাধ্যতামূলক হতে পারে — **Grants** ট্যাবে GST Checker যাচাই করুন।`;
    }
    return `**GST Eligibility Check — ${a.headline}**: For **${profile.unitEconomics.gstCategory}** in **${state}**, the conditional threshold is **${a.thresholdLabel}** ${refTags}. At projected turnover of ${fmt(stats.projectedAnnualTurnover)}/yr: ${a.reasons[0]} ${caveats} Open the **Grants** tab to test inter-state, e-commerce, mixed supply, and RCM triggers.`;
  }

  if (rule === "RULE_AFFORDABLE_UNITS") {
    const batchRevenue = stats.affordableUnits * profile.unitEconomics.sellingPrice;
    const batchGrossNet = stats.affordableUnits * stats.marginPerUnit;
    if (stats.isLossMaking) {
      if (lang === "hi") {
        return `**Affordable Batch (⚠️ Loss-Making Business)**: ${fmt(stats.workingCapital)} वर्किंग कैपिटल से आप **${stats.affordableUnits} units** बना सकते हैं, लेकिन हर यूनिट पर **${fmt(stats.marginPerUnit)}** (${stats.marginPct}%) का **नुकसान** है — पूरा बैच बेचने पर **${fmt(batchGrossNet)} का ग्रॉस लॉस** होगा! पहले कीमत बढ़ाएं या लागत घटाएं [RAG:UNIT-ECON]।`;
      }
      return `**Affordable Batch (⚠️ Loss-Making Business)**: Your ${fmt(stats.workingCapital)} working capital can fund **${stats.affordableUnits} units**, but every sale loses **${fmt(stats.marginPerUnit)}** (${stats.marginPct}%) — selling the batch produces a **gross loss of ${fmt(Math.abs(batchGrossNet))}** (revenue ${fmt(batchRevenue)} vs higher cost). Raise selling price or cut unit cost before producing [RAG:UNIT-ECON].`;
    }
    if (lang === "hi") {
      return `**Affordable Units**: ${fmt(profile.capital)} कैपिटल में से ${fmt(stats.totalCapExLean)} लीन CapEx निकालने के बाद **${fmt(stats.workingCapital)}** वर्किंग कैपिटल बचता है। ${fmt(profile.unitEconomics.variableCost)}/unit लागत से आप एक बैच में **${stats.affordableUnits} units** बना सकते हैं (रेवेन्यू ${fmt(batchRevenue)}, ग्रॉस प्रॉफिट ${fmt(batchGrossNet)}, मार्जिन ${stats.marginPct}%) [RAG:UNIT-ECON]।`;
    }
    return `**Affordable Batch**: After reserving ${fmt(stats.totalCapExLean)} for lean CapEx from ${fmt(profile.capital)}, you have **${fmt(stats.workingCapital)}** working capital left. At ${fmt(profile.unitEconomics.variableCost)}/unit variable cost, you can fund **${stats.affordableUnits} units** upfront (${fmt(batchRevenue)} revenue, ${fmt(batchGrossNet)} gross profit at ${stats.marginPct}% margin) [RAG:UNIT-ECON].`;
  }

  if (rule === "RULE_DAILY_TARGET_10K") {
    if (stats.isLossMaking) {
      return lang === "hi"
        ? `**⚠️ Loss-Making Business**: आपकी कीमत (${fmt(profile.unitEconomics.sellingPrice)}) प्रति यूनिट लागत (${fmt(profile.unitEconomics.variableCost)}) से कम है — हर बिक्री पर **${fmt(stats.marginPerUnit)}** (${stats.marginPct}%) का नुकसान हो रहा है। अधिक ऑर्डर बेचने से घाटा और बढ़ेगा। पहले प्राइसिंग या लागत ठीक करें [RAG:UNIT-ECON]।`
        : `**⚠️ Loss-Making Business**: Selling price (${fmt(profile.unitEconomics.sellingPrice)}) is below variable cost (${fmt(profile.unitEconomics.variableCost)}), creating a **${fmt(stats.marginPerUnit)}/unit (${stats.marginPct}%) loss**. Selling more units will increase total losses — raise price above ${fmt(profile.unitEconomics.variableCost)} or cut unit cost before scaling [RAG:UNIT-ECON].`;
    }
    if (stats.isBreakEvenOnly) {
      return lang === "hi"
        ? `**Zero-Margin Warning**: आपकी कीमत (${fmt(profile.unitEconomics.sellingPrice)}) और लागत (${fmt(profile.unitEconomics.variableCost)}) बराबर हैं (मार्जिन **₹0/unit**)। इससे ${fmt(stats.profitGoal)}/महीना प्रॉफिट टारगेट कभी पूरा नहीं होगा। पहले मार्जिन बनाएं [RAG:UNIT-ECON]।`
        : `**Zero-Margin Warning**: Selling price (${fmt(profile.unitEconomics.sellingPrice)}) equals variable cost (${fmt(profile.unitEconomics.variableCost)}), leaving **₹0/unit margin**. You cannot reach ${fmt(stats.profitGoal)}/mo profit at break-even pricing [RAG:UNIT-ECON].`;
    }
    if (lang === "hi") {
      return `**${fmt(stats.profitGoal)}/महीना प्रॉफिट टारगेट**: ${fmt(stats.marginPerUnit)}/unit मार्जिन और ${fmt(profile.unitEconomics.fixedDailyCost)}/दिन फिक्स्ड खर्च के साथ आपको रोज़ सिर्फ़ **${stats.dailyOrdersFor10k} paid orders** चाहिए (~${fmt(stats.dailyNetAt10k * 30)}/महीना नेट प्रॉफिट) [RAG:UNIT-ECON]।`;
    }
    return `**Target for ${fmt(stats.profitGoal)}/mo Profit**: With **${fmt(stats.marginPerUnit)}/unit** margin and ${fmt(profile.unitEconomics.fixedDailyCost)}/day fixed cost, you need **${stats.dailyOrdersFor10k} paid orders/day** (~${fmt(stats.dailyNetAt10k * 30)}/mo net profit) [RAG:UNIT-ECON]. Lock 25 repeat campus buyers via WhatsApp first [RAG:PMF-40].`;
  }

  // RULE_PAYBACK_PERIOD_DAYS
  if (stats.isLossMaking) {
    return lang === "hi"
      ? `**⚠️ Loss-Making Business — Payback Impossible**: हर बिक्री पर **${fmt(stats.marginPerUnit)}** (${stats.marginPct}%) का नुकसान हो रहा है। ₹0 CapEx होने पर भी बिज़नेस प्रॉफिटेबल नहीं हो सकता। पहले कीमत बढ़ाएं या लागत घटाएं [RAG:UNIT-ECON]।`
      : `**⚠️ Loss-Making Business — Payback Impossible**: Every unit sold loses **${fmt(stats.marginPerUnit)}** (${stats.marginPct}%). Setup spend (${fmt(stats.totalCapExLean)}) can never be recovered — and even ₹0 setup still loses cash on every order. Fix pricing or unit cost first [RAG:UNIT-ECON].`;
  }
  if (stats.isBreakEvenOnly) {
    return lang === "hi"
      ? `**Payback Impossible (₹0 Margin)**: प्रति यूनिट मार्जिन **₹0** है, इसलिए ${fmt(stats.totalCapExLean)} CapEx रिकवर नहीं हो सकता [RAG:UNIT-ECON]।`
      : `**Payback Impossible (₹0 Margin)**: Unit margin is **₹0/unit**, so setup spend of ${fmt(stats.totalCapExLean)} cannot be recovered. Increase price or lower variable cost first [RAG:UNIT-ECON].`;
  }
  if (stats.totalCapExLean === 0) {
    return lang === "hi"
      ? `**Payback Period**: आपका लीन CapEx **₹0** है — पहली ही बिक्री से शुद्ध लाभ शुरू होता है! पारंपरिक सेटअप की तुलना में आपने **${fmt(stats.totalCapExSaved)}** बचाए हैं [RAG:UNIT-ECON]।`
      : `**Payback Estimate**: Your lean CapEx is **₹0** — you break even on setup immediately! Your CapEx swaps preserved **${fmt(stats.totalCapExSaved)}** vs a traditional launch [RAG:UNIT-ECON].`;
  }
  if (lang === "hi") {
    return `**Payback Period**: आपके लीन CapEx (${fmt(stats.totalCapExLean)}) की वसूली रोज़ ${stats.dailyOrdersFor10k} ऑर्डर (~${fmt(stats.dailyNetAt10k)}/दिन नेट) पर लगभग **${stats.paybackDays} दिनों** में हो जाएगी। पारंपरिक सेटअप की तुलना में आपने **${fmt(stats.totalCapExSaved)}** बचाए हैं [RAG:UNIT-ECON]।`;
  }
  return `**Payback Estimate**: At ${stats.dailyOrdersFor10k} orders/day (${fmt(stats.dailyNetAt10k)}/day net profit), your lean setup spend of **${fmt(stats.totalCapExLean)}** pays back in roughly **${stats.paybackDays} days**. Your CapEx swaps preserved **${fmt(stats.totalCapExSaved)}** vs a traditional launch [RAG:UNIT-ECON].`;
}

export async function runCoFounderPipeline(params: {
  message: string;
  langSetting: LangCode | "auto";
  fallbackLang: LangCode;
  profile: FounderProfile;
  testers: BetaTester[];
  history: ChatMessage[];
  isProactive?: boolean;
}): Promise<{ reply: string; lang: LangCode; trace: PipelineTrace }> {
  const startedAt = performance.now();
  const detectedLang =
    params.langSetting === "auto"
      ? detectLanguage(params.message, params.fallbackLang)
      : params.langSetting;

  const stats = computeJevUnitStats(params.profile);
  const route = params.isProactive
    ? { isJevOnly: false, rule: "RULE_PROACTIVE_COFOUNDER_CHECKIN" }
    : classifyLocalRule(params.message);
  const ragChunks = retrieveRagChunks(
    `${params.message} ${params.profile.category} ${route.rule}`,
    3
  );

  const paidOrders = params.testers.filter(
    (t) => t.stage === "paid" || t.stage === "repeat"
  ).length;
  const repeatOrders = params.testers.filter((t) => t.stage === "repeat").length;

  const jevJson: Record<string, string | number | boolean> = {
    marginPerUnit: stats.marginPerUnit,
    marginPct: stats.marginPct,
    isLossMaking: stats.isLossMaking,
    isBreakEvenOnly: stats.isBreakEvenOnly,
    workingCapital: stats.workingCapital,
    affordableUnits: stats.affordableUnits,
    monthlyProfitGoal: stats.profitGoal,
    dailyOrdersForGoal: stats.dailyOrdersFor10k,
    dailyNetAtGoal: stats.dailyNetAt10k,
    paybackDays: stats.paybackDays,
    projectedAnnualTurnover: stats.projectedAnnualTurnover,
    gstStatus: stats.gstStatus,
    paidOrders,
    repeatOrders,
  };

  if (route.isJevOnly) {
    const reply = formatJevOnlyReply(
      route.rule,
      stats,
      params.profile,
      detectedLang
    );
    const latencyMs = Math.max(4, Math.round(performance.now() - startedAt));
    return {
      reply,
      lang: detectedLang,
      trace: {
        detectedLang,
        routerRule: route.rule,
        path: "JEV_ONLY",
        jevJson,
        ragChunks: ragChunks.map((c) => ({ id: c.id, title: c.title })),
        finalWriterSummary: "Deterministic Jev rule template (zero LLM spend)",
        latencyMs,
        estTokens: 0,
        rupeesSaved: 18,
      },
    };
  }

  // JEV_PLUS_GEMMA4 path via server-side Gemini endpoint
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 45_000);
  let res: Response;
  try {
    res = await fetch("/api/cofounder/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        message: params.message,
        lang: detectedLang,
        profile: params.profile,
        jevJson,
        ragChunks: ragChunks.map((c) => ({
          id: c.id,
          title: c.title,
          summary: c.summary,
        })),
        history: params.history.slice(-6).map((m) => ({
          role: m.role,
          text: m.text,
        })),
        isProactive: params.isProactive,
      }),
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new Error("Co-Founder AI timed out. Please try again.");
    }
    throw new Error("Unable to reach Co-Founder AI server. Check your connection.");
  } finally {
    window.clearTimeout(timeoutId);
  }

  let data: {
    reply?: string;
    error?: string;
    latencyMs?: number;
    estTokens?: number;
    rupeesSaved?: number;
    model?: string;
  } = {};
  try {
    data = await res.json();
  } catch {
    throw new Error("Received an invalid response from Co-Founder AI.");
  }
  if (!res.ok || !data.reply) {
    throw new Error(data.error || "Unable to reach Co-Founder AI.");
  }

  return {
    reply: data.reply,
    lang: detectedLang,
    trace: {
      detectedLang,
      routerRule: route.rule,
      path: "JEV_PLUS_GEMMA4",
      jevJson,
      ragChunks: ragChunks.map((c) => ({ id: c.id, title: c.title })),
      finalWriterSummary: `Grounded ${data.model || "Gemini"} response with [RAG:*] citations`,
      latencyMs:
        typeof data.latencyMs === "number"
          ? data.latencyMs
          : Math.round(performance.now() - startedAt),
      estTokens: typeof data.estTokens === "number" ? data.estTokens : 240,
      rupeesSaved: typeof data.rupeesSaved === "number" ? data.rupeesSaved : 18,
    },
  };
}
