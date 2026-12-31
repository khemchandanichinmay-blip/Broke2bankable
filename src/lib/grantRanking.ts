import type { FounderProfile, GrantScheme } from "../types/b2b";
import { GRANT_SCHEMES } from "./ragData";

export interface GrantApplyStep {
  id: string;
  title: string;
  detail: string;
}

export interface GrantGuide {
  id: GrantScheme["id"];
  fundingType: "Collateral-free Loan" | "Non-dilutive Grant" | "Credit-linked Subsidy";
  timeline: string;
  bestFor: string;
  officialPortalName: string;
  officialPortalUrl: string;
  documents: string[];
  applySteps: GrantApplyStep[];
}

export const GRANT_GUIDES: Record<GrantScheme["id"], GrantGuide> = {
  "MUDRA-SHISHU": {
    id: "MUDRA-SHISHU",
    fundingType: "Collateral-free Loan",
    timeline: "7–21 days",
    bestFor: "Small launches under ₹50,000 with early UPI sales",
    officialPortalName: "JanSamarth / PMMY Portal",
    officialPortalUrl: "https://www.jansamarth.in/",
    documents: [
      "Aadhaar Card & PAN Card",
      "Free Udyam MSME Certificate (udyamregistration.gov.in)",
      "Last 1–3 months bank / UPI statement",
      "Passport photo & simple 1-page cost/sales sheet",
    ],
    applySteps: [
      {
        id: "m1",
        title: "Register Udyam MSME for free",
        detail: "Go to udyamregistration.gov.in, link Aadhaar + PAN, and download your free certificate in 10 minutes.",
      },
      {
        id: "m2",
        title: "Collect 10+ UPI sales proofs",
        detail: "Accept payments on a dedicated UPI QR so your bank statement clearly shows real customer demand.",
      },
      {
        id: "m3",
        title: "Check eligibility on JanSamarth",
        detail: "Open jansamarth.in → Business Activity Loans → Pradhan Mantri Mudra Yojana (Shishu tier up to ₹50,000).",
      },
      {
        id: "m4",
        title: "Submit at your nearest bank branch",
        detail: "Choose your existing bank (SBI, PNB, Bank of Baroda, etc.) and carry your printed Udyam + unit cost sheet.",
      },
      {
        id: "m5",
        title: "Track approval & avoid middlemen",
        detail: "No collateral or agent fee is required for Shishu loans. Save your application reference number.",
      },
    ],
  },
  "PMEGP": {
    id: "PMEGP",
    fundingType: "Credit-linked Subsidy",
    timeline: "30–60 days",
    bestFor: "New manufacturing, food, craft or local service setups",
    officialPortalName: "KVIC PMEGP e-Portal",
    officialPortalUrl: "https://www.kviconline.gov.in/pmegpeportal/",
    documents: [
      "Aadhaar, PAN & Category Certificate (if applicable)",
      "Udyam MSME Certificate",
      "Simple Project Report (DPR) with CapEx & costs",
      "8th-pass / education proof (for larger project sizes)",
    ],
    applySteps: [
      {
        id: "g1",
        title: "Prepare a 1–2 page Project Report (DPR)",
        detail: "List equipment costs (use your CapEx Swap savings), expected monthly sales, and unit profit clearly.",
      },
      {
        id: "g2",
        title: "Create applicant login on KVIC portal",
        detail: "Visit kviconline.gov.in/pmegpeportal → Application for New Unit → fill personal & business details.",
      },
      {
        id: "g3",
        title: "Select your implementing agency",
        detail: "Pick KVIC, KVIB, or District Industries Centre (DIC) based on your rural/urban pin code.",
      },
      {
        id: "g4",
        title: "Attend short district screening",
        detail: "Once shortlisted, present your sample/orders proof and confirm your 5%–10% founder margin contribution.",
      },
      {
        id: "g5",
        title: "Complete free EDP training & receive subsidy",
        detail: "After bank sanction, complete the required Entrepreneurship Development Programme (online/offline) to unlock margin subsidy.",
      },
    ],
  },
  "NIDHI-PRAYAS": {
    id: "NIDHI-PRAYAS",
    fundingType: "Non-dilutive Grant",
    timeline: "45–90 days",
    bestFor: "Student & novel product/prototype ideas via an incubator",
    officialPortalName: "DST NIDHI-PRAYAS Portal",
    officialPortalUrl: "https://nidhi-prayas.org/",
    documents: [
      "1-page Problem & Prototype Concept Note",
      "Simple prototype budget & milestone timeline",
      "Beta user feedback or paid trial summary",
      "ID proof & student/founder bio",
    ],
    applySteps: [
      {
        id: "p1",
        title: "Shortlist a nearby PRAYAS Centre (TBI)",
        detail: "Visit nidhi-prayas.org and find a DST-approved college/city Technology Business Incubator accepting applications.",
      },
      {
        id: "p2",
        title: "Show why your idea solves a real problem",
        detail: "Include photos/mockups, customer interviews, and early beta orders — juries value real demand over buzzwords.",
      },
      {
        id: "p3",
        title: "Prepare milestone-based budget",
        detail: "Break down exactly how the grant builds your working prototype (materials, testing, tooling — not personal salary).",
      },
      {
        id: "p4",
        title: "Submit online during open cohort window",
        detail: "Apply directly on the selected incubator's portal form before the cohort deadline.",
      },
      {
        id: "p5",
        title: "Pitch in the 5-minute jury round",
        detail: "Explain unit cost, local demand proof, and what working prototype you will deliver in 6–12 months.",
      },
    ],
  },
  "SISFS": {
    id: "SISFS",
    fundingType: "Non-dilutive Grant",
    timeline: "60–90 days",
    bestFor: "Scaling ventures ready for DPIIT recognition & Pvt Ltd/LLP",
    officialPortalName: "Startup India Seed Fund Portal",
    officialPortalUrl: "https://seedfund.startupindia.gov.in/",
    documents: [
      "Company incorporation (Pvt Ltd / LLP / Partnership)",
      "DPIIT Startup India Recognition Certificate",
      "Pitch deck (8–10 slides) with traction & unit economics",
      "Bank & repeat customer proof",
    ],
    applySteps: [
      {
        id: "s1",
        title: "Validate traction & positive unit margin first",
        detail: "Hit 20+ paid orders and repeat buyers before paying incorporation fees.",
      },
      {
        id: "s2",
        title: "Incorporate & get DPIIT recognition",
        detail: "Register as Pvt Ltd/LLP (if ready) and apply for free DPIIT recognition on startupindia.gov.in.",
      },
      {
        id: "s3",
        title: "Select up to 3 incubators on SISFS portal",
        detail: "Go to seedfund.startupindia.gov.in → Apply Now → pick incubators that actively fund your sector.",
      },
      {
        id: "s4",
        title: "Upload your lean pitch deck & fund plan",
        detail: "Clearly separate PoC grant needs (up to ₹20L) vs market-entry debt/convertible needs (up to ₹50L).",
      },
      {
        id: "s5",
        title: "Complete Incubator Screening Committee pitch",
        detail: "Lead with your verified repeat rate, gross margin, and local customer feedback.",
      },
    ],
  },
};

export interface RankedGrantScheme {
  scheme: GrantScheme;
  guide: GrantGuide;
  rank: number;
  readinessPct: number;
  fitScore: number;
  criteriaDone: number;
  criteriaTotal: number;
  reason: string;
}

export function evalGrantCriterion(
  c: GrantScheme["criteria"][number],
  profile: FounderProfile,
  paidOrders: number,
  repeatOrders: number,
  x402Buys: number
): { done: boolean; missing: string } {
  switch (c.check) {
    case "udyam":
      return {
        done: profile.udyamRegistered,
        missing: "Register free Udyam certificate (takes ~10 min online)",
      };
    case "paid_orders": {
      const tgt = c.target || 10;
      const left = Math.max(0, tgt - paidOrders);
      return {
        done: paidOrders >= tgt,
        missing: `Need ${left} more paid orders (${paidOrders}/${tgt} done)`,
      };
    }
    case "repeat_orders": {
      const tgt = c.target || 3;
      const left = Math.max(0, tgt - repeatOrders);
      return {
        done: repeatOrders >= tgt,
        missing: `Need ${left} more repeat buyers (${repeatOrders}/${tgt} done)`,
      };
    }
    case "x402_buys": {
      const tgt = c.target || 2;
      const left = Math.max(0, tgt - x402Buys);
      return {
        done: x402Buys >= tgt,
        missing: `Complete ${left} more x402 market checks (${x402Buys}/${tgt} done)`,
      };
    }
    case "margin_positive": {
      const realMargin =
        profile.unitEconomics.sellingPrice - profile.unitEconomics.variableCost;
      return {
        done: realMargin > 0,
        missing:
          realMargin < 0
            ? `Currently losing ₹${Math.abs(realMargin)}/unit — raise price above ₹${profile.unitEconomics.variableCost} first`
            : realMargin === 0
              ? `Zero profit margin — raise selling price above ₹${profile.unitEconomics.variableCost}`
              : "Positive margin verified",
      };
    }
    case "capital_plan":
      return {
        done: profile.capExSwaps.length > 0,
        missing: "Add your CapEx swap plan in the setup wizard",
      };
  }
}

export function rankGrantSchemes(params: {
  profile: FounderProfile;
  paidOrders: number;
  repeatOrders: number;
  x402Buys: number;
}): RankedGrantScheme[] {
  const { profile, paidOrders, repeatOrders, x402Buys } = params;
  const capital = profile.capital || 0;
  const stage = profile.currentStage || "idea";
  const category = profile.category;

  const scored = GRANT_SCHEMES.map((scheme) => {
    const guide = GRANT_GUIDES[scheme.id];
    const results = scheme.criteria.map((c) =>
      evalGrantCriterion(c, profile, paidOrders, repeatOrders, x402Buys)
    );
    const criteriaDone = results.filter((r) => r.done).length;
    const criteriaTotal = scheme.criteria.length;
    const readinessPct = Math.round((criteriaDone / criteriaTotal) * 100);

    // Base score combines real readiness (55%) + founder profile suitability (45%)
    let suitability = 50;
    let reason = "";

    if (scheme.id === "MUDRA-SHISHU") {
      if (capital <= 50000) suitability += 35;
      else suitability += 10;
      if (stage === "idea" || stage === "early_sales") suitability += 12;
      if (category === "food" || category === "craft" || category === "apparel" || category === "agri") {
        suitability += 8;
      }
      if (profile.udyamRegistered) suitability += 5;
      reason =
        capital > 0 && capital <= 50000
          ? `Best match for your ₹${capital.toLocaleString("en-IN")} starting budget — zero collateral and no company registration needed.`
          : "Fastest starting funding (7–21 days) with simple Aadhaar + Udyam + UPI sales proof.";
    } else if (scheme.id === "PMEGP") {
      if (category === "food" || category === "agri" || category === "craft" || category === "apparel") {
        suitability += 26;
      } else {
        suitability += 14;
      }
      if (capital >= 15000) suitability += 18;
      else suitability += 8;
      if (paidOrders >= 5 || profile.udyamRegistered) suitability += 12;
      reason =
        "Strong 15%–35% government margin subsidy when setting up equipment or a local production unit.";
    } else if (scheme.id === "NIDHI-PRAYAS") {
      if (category === "services") suitability += 22;
      else if (category === "agri" || category === "craft") suitability += 14;
      else suitability += 8;
      if (stage === "idea" || stage === "prototype") suitability += 24;
      else suitability += 8;
      if (repeatOrders >= 2) suitability += 8;
      reason =
        stage === "prototype" || stage === "idea"
          ? "Strong non-dilutive option if your product is an innovative prototype pitched through a college incubator."
          : "Useful prototype grant through DST-approved incubators (no repayment, no equity taken).";
    } else {
      // SISFS
      if (paidOrders >= 15 && repeatOrders >= 3) suitability += 36;
      else if (paidOrders >= 8) suitability += 16;
      else suitability -= 4;
      if (stage === "early_sales") suitability += 16;
      if (capital >= 25000) suitability += 10;
      reason =
        paidOrders >= 15
          ? "Your traction is approaching seed-fund stage — unlocks up to ₹20L grant after DPIIT recognition."
          : "Best saved for later once you have 20+ paid orders, repeat buyers, and a Pvt Ltd / LLP entity.";
    }

    const clampedSuitability = Math.max(20, Math.min(100, suitability));
    const fitScore = Math.round(readinessPct * 0.55 + clampedSuitability * 0.45);

    return {
      scheme,
      guide,
      readinessPct,
      fitScore,
      criteriaDone,
      criteriaTotal,
      reason,
    };
  });

  // Sort highest fitScore first; tie-break by readinessPct then simpler timeline (Mudra -> PMEGP -> NIDHI -> SISFS)
  const orderHint: Record<GrantScheme["id"], number> = {
    "MUDRA-SHISHU": 1,
    PMEGP: 2,
    "NIDHI-PRAYAS": 3,
    SISFS: 4,
  };

  scored.sort((a, b) => {
    if (b.fitScore !== a.fitScore) return b.fitScore - a.fitScore;
    if (b.readinessPct !== a.readinessPct) return b.readinessPct - a.readinessPct;
    return orderHint[a.scheme.id] - orderHint[b.scheme.id];
  });

  return scored.map((item, idx) => ({
    ...item,
    rank: idx + 1,
  }));
}
