import { DEFAULT_GST_FLAGS, getBaseThresholdForState } from "./gst";
import {
  BetaTester,
  FounderProfile,
  LangCode,
  PersistedState,
  SprintTask,
  VentureCategory,
  X402Source,
} from "../types/b2b";

export const INDIAN_CITIES = [
  { city: "Jaipur", state: "Rajasthan" },
  { city: "Indore", state: "Madhya Pradesh" },
  { city: "Lucknow", state: "Uttar Pradesh" },
  { city: "Coimbatore", state: "Tamil Nadu" },
  { city: "Siliguri", state: "West Bengal" },
  { city: "Patna", state: "Bihar" },
  { city: "Surat", state: "Gujarat" },
  { city: "Nagpur", state: "Maharashtra" },
  { city: "Bhubaneswar", state: "Odisha" },
  { city: "Hyderabad", state: "Telangana" },
  { city: "Dehradun", state: "Uttarakhand" },
  { city: "Imphal", state: "Manipur" },
  { city: "Aizawl", state: "Mizoram" },
  { city: "Kohima", state: "Nagaland" },
  { city: "Agartala", state: "Tripura" },
  { city: "Shillong", state: "Meghalaya" },
  { city: "Gangtok", state: "Sikkim" },
  { city: "Puducherry", state: "Puducherry" },
];

export const CATEGORY_LABELS: Record<VentureCategory, string> = {
  food: "Food & Tiffin",
  craft: "Handmade & D2C",
  services: "Campus Services / Tech",
  agri: "Agri & Farm Direct",
  apparel: "Thrift & Apparel",
};

export function generateOfflineBlueprint(params: {
  ideaText: string;
  category: VentureCategory;
  city: string;
  stateName: string;
  capital: number;
  dailyHours: number;
  whatsapp?: string;
  lang?: LangCode;
  problemSolved?: string;
  targetCustomer?: string;
  salesChannels?: string[];
  supplyType?: "goods" | "services" | "mixed";
  excludedGoods?: boolean;
  monthlyProfitGoal?: number;
  plannedPrice?: number;
  existingAssets?: string[];
  currentStage?: "idea" | "prototype" | "early_sales";
  biggestBottleneck?: string;
}): FounderProfile {
  const cap = Math.max(500, Math.min(50000, Math.round(params.capital)));
  const title =
    params.ideaText.trim() || "Campus Protein Poha & Sprout Tiffin";
  const isService = params.category === "services";
  const buyer = params.targetCustomer?.trim() || "local campus buyers";
  const problem = params.problemSolved?.trim() || "";
  const channels = params.salesChannels || ["Campus / Local Pickup", "WhatsApp Direct"];
  const assets = params.existingAssets || [];
  const profitGoal = Math.max(1000, Math.round(params.monthlyProfitGoal || 10000));
  const gstCategory = params.supplyType || (isService ? "services" : "goods");
  const resolvedState = params.stateName || "Rajasthan";

  const templates: Record<
    VentureCategory,
    {
      price: number;
      varCost: number;
      fixedDaily: number;
      fssai: boolean;
      headline: string;
      wa: string;
      swaps: Array<{
        item: string;
        traditionalCost: number;
        leanOption: string;
        ratio: number;
        note: string;
      }>;
    }
  > = {
    food: {
      price: 85,
      varCost: 38,
      fixedDaily: 120,
      fssai: true,
      headline: problem
        ? `Built for ${buyer} in ${params.city} — ${problem}`
        : `Hot, macro-packed drop for ${buyer} in ${params.city}`,
      wa: `Hey! Launching ${title} for ${buyer} in ${params.city}${problem ? ` (${problem})` : ""}. Fresh daily batch at ₹{PRICE} (only 25 trial spots). Reply YES to reserve yours!`,
      swaps: [
        {
          item: "Commercial Kitchen Rent",
          traditionalCost: 22000,
          leanOption: "Shared Home/Hostel Pre-Order Batch",
          ratio: 0.14,
          note: "Zero lock-in rent until 25+ repeat orders.",
        },
        {
          item: "Printed Custom Boxes",
          traditionalCost: 8500,
          leanOption: "Food-Grade Kraft Pouches + Stamp Seal",
          ratio: 0.18,
          note: "Looks artisanal at ~₹3.80–₹4/pack.",
        },
        {
          item: "Delivery Fleet / Aggregator",
          traditionalCost: 14000,
          leanOption: "Campus Pickup Point + WhatsApp Window",
          ratio: 0.08,
          note: "Saves 25%–30% aggregator commission [RAG:ONDC-SELL].",
        },
      ],
    },
    craft: {
      price: 299,
      varCost: 130,
      fixedDaily: 80,
      fssai: false,
      headline: problem
        ? `Small-batch handmade for ${buyer} in ${params.city} — ${problem}`
        : `Small-batch handmade drop for ${buyer} in ${params.city}`,
      wa: `Introducing ${title} — limited handmade drop for ${buyer} in ${params.city} at ₹{PRICE}. Only 25 beta pieces available! Reply ORDER to claim.`,
      swaps: [
        {
          item: "Bulk Raw Inventory",
          traditionalCost: 18000,
          leanOption: "Pre-Order Micro-Batch (Made to Order)",
          ratio: 0.28,
          note: "Eliminates dead stock risk.",
        },
        {
          item: "Shopify + Paid Ads",
          traditionalCost: 12000,
          leanOption: "Instagram Reels + Direct UPI QR Link",
          ratio: 0.05,
          note: "Zero MDR settlement [RAG:UPI-ZERO].",
        },
        {
          item: "Custom Mould Packaging",
          traditionalCost: 6000,
          leanOption: "Local Print Shop Thank-You Card + Jute Tie",
          ratio: 0.15,
          note: "Unbox-worthy feel under ₹12/order.",
        },
      ],
    },
    services: {
      price: 499,
      varCost: 90,
      fixedDaily: 50,
      fssai: false,
      headline: problem
        ? `Fast ${title} for ${buyer} in ${params.city} — ${problem}`
        : `Fast, reliable ${title} for ${buyer} in ${params.city}`,
      wa: `Need help fast? Offering ${title} for ${buyer} in ${params.city} at founder beta rate ₹{PRICE} (first 25 slots only). Ping me on WhatsApp!`,
      swaps: [
        {
          item: "Co-Working Office Lease",
          traditionalCost: 15000,
          leanOption: "Library/Home Desk + Google Meet Slot",
          ratio: 0.0,
          note: "Keep fixed overhead zero during PoC.",
        },
        {
          item: "Paid SaaS CRM Suite",
          traditionalCost: 7500,
          leanOption: "Google Sheet + WhatsApp Broadcast List",
          ratio: 0.04,
          note: "Good enough for first 100 clients.",
        },
        {
          item: "Agency Portfolio Website",
          traditionalCost: 18000,
          leanOption: "1-Page Notion/QR Beta Poster",
          ratio: 0.06,
          note: "Launch in 2 hours instead of 2 weeks.",
        },
      ],
    },
    agri: {
      price: 160,
      varCost: 78,
      fixedDaily: 110,
      fssai: true,
      headline: problem
        ? `Farm-direct for ${buyer} in ${params.city} — ${problem}`
        : `Direct-from-farm fresh harvest for ${buyer} in ${params.city}`,
      wa: `Farm-direct ${title} arriving this Sunday for ${buyer} in ${params.city}! Zero middlemen, ₹{PRICE}/pack. Reply FRESH to book one of 25 slots.`,
      swaps: [
        {
          item: "Cold Storage Unit",
          traditionalCost: 35000,
          leanOption: "Sunday Pre-Booked Harvest Window",
          ratio: 0.12,
          note: "Sell out within 8 hours of pickup.",
        },
        {
          item: "Wholesale Truck Lease",
          traditionalCost: 18000,
          leanOption: "Shared Tempo / Morning Auto Slot",
          ratio: 0.2,
          note: "Split cost per trip across 25 orders.",
        },
        {
          item: "Retail Shopfront Deposit",
          traditionalCost: 30000,
          leanOption: "Society Gate Pop-Up + UPI Standee",
          ratio: 0.06,
          note: "Turn residential societies into weekly hubs.",
        },
      ],
    },
    apparel: {
      price: 449,
      varCost: 210,
      fixedDaily: 90,
      fssai: false,
      headline: problem
        ? `Curated drop for ${buyer} in ${params.city} — ${problem}`
        : `Curated limited drop for ${buyer} in ${params.city}`,
      wa: `New drop live for ${buyer}! ${title} starting ₹{PRICE} in ${params.city}. Only 25 curated pieces — DM or reply DROP to lock size.`,
      swaps: [
        {
          item: "Full Size-Run Stock",
          traditionalCost: 28000,
          leanOption: "Curated 10-Piece Drop + Restock Votes",
          ratio: 0.34,
          note: "Only stock sizes your beta group votes for.",
        },
        {
          item: "Studio Photoshoot",
          traditionalCost: 12000,
          leanOption: "Golden-Hour Terrace Shoot on Phone",
          ratio: 0.02,
          note: "Authentic campus shots outperform studio.",
        },
        {
          item: "Retail Rack Space",
          traditionalCost: 16000,
          leanOption: "Hostel Fest Pop-Up Table",
          ratio: 0.1,
          note: "High impulse traffic with zero monthly rent.",
        },
      ],
    },
  };

  const t = templates[params.category];
  const price =
    typeof params.plannedPrice === "number" && params.plannedPrice >= 10
      ? Math.round(params.plannedPrice)
      : t.price;

  const hasKitchen = assets.includes("Home Kitchen / Mixer");
  const hasPhone = assets.includes("Smartphone + Camera");
  const hasLaptop = assets.includes("Laptop / Wi-Fi");
  const hasBike = assets.includes("Two-Wheeler");
  const hasTools = assets.includes("Sewing / Craft Tools");

  const effectiveSwaps = t.swaps.map((s) => {
    const ownedMatch =
      (hasKitchen && /kitchen/i.test(s.item)) ||
      (hasPhone && /photo|shopify|ads/i.test(s.item)) ||
      (hasLaptop && /crm|website/i.test(s.item)) ||
      (hasBike && /delivery|truck/i.test(s.item)) ||
      (hasTools && /raw|size-run/i.test(s.item) && params.category === "craft");
    if (ownedMatch) {
      return {
        ...s,
        ratio: 0,
        leanOption: `Use your existing asset (${s.leanOption})`,
        note: `Zero upfront spend — leverages equipment you already own.`,
      };
    }
    return s;
  });

  const rawSwapSum = effectiveSwaps.reduce(
    (acc, s) =>
      acc + (s.ratio === 0 ? 0 : Math.max(100, Math.round(cap * s.ratio))),
    0
  );
  const scaleFactor =
    rawSwapSum > cap * 0.72 && rawSwapSum > 0 ? (cap * 0.72) / rawSwapSum : 1;

  const capExSwaps = effectiveSwaps.map((s, idx) => {
    const leanCost =
      s.ratio === 0 ? 0 : Math.round(Math.max(100, cap * s.ratio * scaleFactor));
    return {
      id: `swap-${idx + 1}`,
      item: s.item,
      traditionalCost: s.traditionalCost,
      leanOption: s.leanOption,
      leanCost,
      saved: Math.max(0, s.traditionalCost - leanCost),
      note: s.note,
    };
  });

  const marginPerUnit = price - t.varCost;
  const dailyOrdersForGoal =
    marginPerUnit > 0
      ? Math.ceil((profitGoal / 30 + t.fixedDaily) / marginPerUnit)
      : 0;

  const interStateSupply = channels.includes("Inter-State Shipping");
  const sellsViaEcommerce = channels.includes("E-Commerce / ONDC");
  const excludedGoods = Boolean(params.excludedGoods);
  const gstThreshold =
    interStateSupply && gstCategory !== "services"
      ? null
      : getBaseThresholdForState(resolvedState, gstCategory, excludedGoods);

  return {
    ideaTitle: title,
    ideaPitch: `${title} for ${buyer} in ${params.city}, ${resolvedState} with ₹${cap.toLocaleString("en-IN")} capital, ${params.dailyHours} hrs/day, targeting ₹${profitGoal.toLocaleString("en-IN")}/mo profit.`,
    category: params.category,
    city: params.city || "Jaipur",
    stateName: resolvedState,
    capital: cap,
    dailyHours: params.dailyHours || 2,
    whatsapp: params.whatsapp?.trim() || "",
    betaHeadline: t.headline,
    starterWhatsApp: t.wa.replace("{PRICE}", String(price)),
    udyamRegistered: false,
    fssaiNeeded: t.fssai,
    gstProfile: {
      ...DEFAULT_GST_FLAGS,
      interStateSupply,
      sellsViaEcommerce,
      excludedGoods,
    },
    problemSolved: problem,
    targetCustomer: params.targetCustomer?.trim() || "",
    salesChannels: channels,
    monthlyProfitGoal: profitGoal,
    existingAssets: assets,
    currentStage: params.currentStage || "idea",
    biggestBottleneck: params.biggestBottleneck || "",
    capExSwaps,
    unitEconomics: {
      sellingPrice: price,
      variableCost: t.varCost,
      marginPerUnit,
      fixedDailyCost: t.fixedDaily,
      estimatedMonthlyUnits: dailyOrdersForGoal * 30,
      gstCategory,
      gstThreshold,
    },
  };
}

export function getX402Catalog(profile: FounderProfile): X402Source[] {
  const city = profile.city || "Jaipur";
  const sp = profile.unitEconomics.sellingPrice;
  const compAggregatorPrice = sp + 25;
  const compDiscountPct = Math.round(
    ((compAggregatorPrice - sp) / Math.max(1, compAggregatorPrice)) * 100
  );
  const directMarginPct =
    sp > 0 ? Math.round((profile.unitEconomics.marginPerUnit / sp) * 100) : 0;

  if (profile.category === "food" || profile.category === "agri") {
    return [
      {
        id: "mandi-pulse",
        title: `Live Mandi Wholesale Rate Sheet (${city})`,
        provider: "AgMarkNet Micro-Node",
        category: "Input Cost",
        priceRupees: 4,
        likelihoodRatio: 1.75,
        summaryHint: "Verify ingredient/raw pack cost against local mandi prices.",
        dataPreview: `Wholesale input basket in ${city} trending 11% below retail kirana; bulk weekly buy trims ₹7/unit.`,
        confidenceBoost: 13,
      },
      {
        id: "hostel-footfall",
        title: `Campus & Hostel Meal Gap Index`,
        provider: "Hyperlocal Pulse India",
        category: "Footfall",
        priceRupees: 6,
        likelihoodRatio: 1.9,
        summaryHint: "Check evening snack/tiffin demand spikes around colleges.",
        dataPreview: `Peak ordering window 7:30–9:30 PM within 1.5 km of student clusters; 62% prefer subscription packs.`,
        confidenceBoost: 14,
      },
      {
        id: "comp-pricing",
        title: `Local Competitor Price Benchmark`,
        provider: "BazaarScan Micro-API",
        category: "Competitor",
        priceRupees: 5,
        likelihoodRatio: 1.55,
        summaryHint: "Compare 8 nearby sellers' menu price and pack size.",
        dataPreview: `Median competitor sells at ₹${compAggregatorPrice} on aggregators; direct ₹${sp} stays ${compDiscountPct}% sharper.`,
        confidenceBoost: 10,
      },
      {
        id: "fssai-check",
        title: `${profile.stateName} Micro-Food Compliance Ping`,
        provider: "ComplianceLite Node",
        category: "Policy",
        priceRupees: 3,
        likelihoodRatio: 1.35,
        summaryHint: "Confirm ₹100/yr FSSAI Basic eligibility vs full license.",
        dataPreview: `Turnover under ₹12L qualifies for FSSAI Basic Registration (₹100/yr on FoSCoS) [RAG:FSSAI-BASIC].`,
        confidenceBoost: 6,
      },
      {
        id: "packaging-rate",
        title: `Kraft Pouch Wholesale Cluster Quotes`,
        provider: "Indiamart Spot Oracle",
        category: "Input Cost",
        priceRupees: 6,
        likelihoodRatio: 1.5,
        summaryHint: "Spot-rate MOQ 100 biodegradable pouches near your district.",
        dataPreview: `Local distributor offers 100 food-grade pouches at ₹380 (₹3.80/unit) with same-day pickup.`,
        confidenceBoost: 9,
      },
    ];
  }

  return [
    {
      id: "demand-pulse",
      title: `${city} Search & Campus Demand Pulse`,
      provider: "Hyperlocal Pulse India",
      category: "Footfall",
      priceRupees: 5,
      likelihoodRatio: 1.82,
      summaryHint: "Measure monthly local queries & willingness to pay.",
      dataPreview: `Tier-2/3 ${city} cluster shows +34% YoY inquiry growth for affordable ${profile.category} offerings.`,
      confidenceBoost: 13,
    },
    {
      id: "comp-benchmark",
      title: `Top 10 Nearby Price & Delivery Audit`,
      provider: "BazaarScan Micro-API",
      category: "Competitor",
      priceRupees: 6,
      likelihoodRatio: 1.65,
      summaryHint: "Benchmark turnaround speed and pricing of rivals.",
      dataPreview:
        directMarginPct > 0
          ? `Direct WhatsApp booking undercuts online platforms by 21% while preserving ${directMarginPct}% margin.`
          : `Direct WhatsApp booking undercuts online platforms by 21%, but your current margin is ${directMarginPct}% (loss-making/break-even — raise price or cut unit cost).`,
      confidenceBoost: 11,
    },
    {
      id: "supplier-moq",
      title: `Small-Batch Supplier MOQ Index`,
      provider: "Indiamart Spot Oracle",
      category: "Input Cost",
      priceRupees: 4,
      likelihoodRatio: 1.48,
      summaryHint: "Find suppliers willing to serve orders under ₹5,000.",
      dataPreview: `3 verified regional vendors accept ₹1,500 trial MOQ with UPI escrow comfort.`,
      confidenceBoost: 9,
    },
    {
      id: "udyam-grant-match",
      title: `${profile.stateName} Grant Window Check`,
      provider: "PolicyLedger x402",
      category: "Policy",
      priceRupees: 5,
      likelihoodRatio: 1.4,
      summaryHint: "Check active Mudra Shishu / incubator cohort deadlines.",
      dataPreview: `Regional banks prioritizing digital-UPI micro-units with 10+ verified orders [RAG:MUDRA-SHISHU].`,
      confidenceBoost: 7,
    },
  ];
}

export function buildSprintTasks(dailyHours: number, profile: FounderProfile): SprintTask[] {
  const totalMin = Math.max(60, Math.round(dailyHours * 60));
  const b1 = Math.round(totalMin * 0.25);
  const b2 = Math.round(totalMin * 0.35);
  const b3 = Math.round(totalMin * 0.2);
  const b4 = Math.max(15, totalMin - b1 - b2 - b3);

  return [
    {
      id: "sp-1",
      title: `Run 1 x402 market check for ${profile.city} input prices`,
      minutes: b1,
      impact: "Raises Bayesian confidence & trims unit cost",
      block: "Evidence",
      completed: false,
    },
    {
      id: "sp-2",
      title: `Print or share Campus Beta Poster with 10 target buyers`,
      minutes: b2,
      impact: "Target: 3–5 new paid trial orders today",
      block: "Sell",
      completed: false,
    },
    {
      id: "sp-3",
      title: `Follow up with last beta buyers on WhatsApp for repeat orders`,
      minutes: b3,
      impact: "Boosts PMF retention toward 25%+",
      block: "Build",
      completed: false,
    },
    {
      id: "sp-4",
      title: `Reconcile today's UPI QR receipts & update Grant Checklist`,
      minutes: b4,
      impact: "Builds Mudra Shishu / PMEGP bank trail",
      block: "Finance",
      completed: false,
    },
  ];
}

export function createInitialRealState(): PersistedState {
  const emptyProfile: FounderProfile = {
    ideaTitle: "",
    ideaPitch: "",
    category: "food",
    city: "",
    stateName: "",
    capital: 0,
    dailyHours: 0,
    whatsapp: "",
    betaHeadline: "",
    starterWhatsApp: "",
    udyamRegistered: false,
    fssaiNeeded: false,
    gstProfile: { ...DEFAULT_GST_FLAGS },
    problemSolved: "",
    targetCustomer: "",
    salesChannels: [],
    monthlyProfitGoal: 10000,
    existingAssets: [],
    currentStage: undefined,
    biggestBottleneck: "",
    capExSwaps: [],
    unitEconomics: {
      sellingPrice: 0,
      variableCost: 0,
      marginPerUnit: 0,
      fixedDailyCost: 0,
      estimatedMonthlyUnits: 0,
      gstCategory: "goods",
      gstThreshold: null,
    },
  };

  return {
    hasOnboarded: false,
    langSetting: "auto",
    profile: emptyProfile,
    x402CapRupees: 50,
    x402Receipts: [],
    priorProb: 0.28,
    testers: [],
    extraQrScans: 0,
    sprintTasks: [],
    streakDays: 0,
    lastActiveDate: "",
    activeScheme: "MUDRA-SHISHU",
  };
}

export function createInitialDemoState(): PersistedState {
  const profile = generateOfflineBlueprint({
    ideaText: "Protein Poha & Sprout Tiffin",
    category: "food",
    city: "Jaipur",
    stateName: "Rajasthan",
    capital: 6000,
    dailyHours: 2,
    whatsapp: "+91 98290 00125",
  });

  const today = new Date().toISOString().slice(0, 10);
  const testers: BetaTester[] = [
    {
      id: "demo-1",
      name: "Rohan Sharma",
      phone: "9829011201",
      segment: "Hostel B (Gym)",
      stage: "repeat",
      orderAmount: 170,
      note: "Sample: ordered 2nd weekly pack",
      date: today,
    },
    {
      id: "demo-2",
      name: "Ananya Verma",
      phone: "9829011202",
      segment: "Hostel A",
      stage: "repeat",
      orderAmount: 170,
      note: "Sample: 2nd order (low-oil option)",
      date: today,
    },
    {
      id: "demo-3",
      name: "Vikram Meena",
      phone: "9829011203",
      segment: "PG Block 4",
      stage: "paid",
      orderAmount: 85,
      note: "Sample: paid via UPI QR",
      date: today,
    },
    {
      id: "demo-4",
      name: "Pooja Saini",
      phone: "9829011204",
      segment: "Library Crew",
      stage: "paid",
      orderAmount: 85,
      note: "Sample: asked about evening batch",
      date: today,
    },
    {
      id: "demo-5",
      name: "Karan Joshi",
      phone: "9829011205",
      segment: "Hostel B (Gym)",
      stage: "paid",
      orderAmount: 85,
      note: "Sample: first trial completed",
      date: today,
    },
    {
      id: "demo-6",
      name: "Neha Tiwari",
      phone: "9829011206",
      segment: "Hostel A",
      stage: "interested",
      orderAmount: 0,
      note: "Sample: replied YES on WhatsApp",
      date: today,
    },
    {
      id: "demo-7",
      name: "Siddharth Rao",
      phone: "9829011207",
      segment: "PG Block 4",
      stage: "interested",
      orderAmount: 0,
      note: "Sample: checking Jain/no-onion option",
      date: today,
    },
    {
      id: "demo-8",
      name: "Divya Nair",
      phone: "9829011208",
      segment: "Library Crew",
      stage: "scanned",
      orderAmount: 0,
      note: "Sample: scanned canteen poster QR",
      date: today,
    },
  ];

  const tasks = buildSprintTasks(2, profile).map((t, i) =>
    i === 0 ? { ...t, completed: true } : t
  );

  return {
    hasOnboarded: true,
    langSetting: "auto",
    profile,
    x402CapRupees: 50,
    x402Receipts: [],
    priorProb: 0.28,
    testers,
    extraQrScans: 14,
    sprintTasks: tasks,
    streakDays: 4,
    lastActiveDate: today,
    activeScheme: "MUDRA-SHISHU",
  };
}
