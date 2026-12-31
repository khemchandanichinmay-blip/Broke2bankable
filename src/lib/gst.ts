export type SupplyType = "goods" | "services" | "mixed";

export type GstEligibilityStatus =
  | "LIKELY_REQUIRED"
  | "VERIFY_REQUIRED"
  | "APPROACHING"
  | "BELOW_THRESHOLD_CONDITIONAL";

export interface GstReference {
  id: string;
  citation: string;
  date: string;
  effectiveFrom: string;
  summary: string;
}

export interface GstProfileFlags {
  interStateSupply: boolean;
  sellsViaEcommerce: boolean;
  hasEcoEnrolment: boolean;
  excludedGoods: boolean;
  reverseChargeOrAgent: boolean;
}

export interface GstFacts {
  stateName: string;
  supplyType: SupplyType;
  aggregateTurnover: number;
  interStateSupply: boolean;
  sellsViaEcommerce: boolean;
  hasEcoEnrolment: boolean;
  excludedGoods: boolean;
  reverseChargeOrAgent: boolean;
}

export interface GstAssessment {
  status: GstEligibilityStatus;
  headline: string;
  applicableThreshold: number | null; // null = compulsory regardless of turnover
  thresholdLabel: string;
  reasons: string[];
  nextSteps: string[];
  references: GstReference[];
}

export const SPECIAL_10L_STATES = [
  "Manipur",
  "Mizoram",
  "Nagaland",
  "Tripura",
] as const;

export const EXCLUDED_20L_GOODS_STATES = [
  "Arunachal Pradesh",
  "Meghalaya",
  "Puducherry",
  "Sikkim",
  "Telangana",
  "Uttarakhand",
] as const;

export const ALL_INDIAN_STATES_UTS = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Lakshadweep",
] as const;

export const GST_OFFICIAL_REFERENCES: Record<string, GstReference> = {
  SEC22: {
    id: "[RAG:GST-20L]",
    citation: "CGST Act, 2017 — Section 22(1)",
    date: "Enacted 12 Apr 2017 (amended 29 Aug 2018)",
    effectiveFrom: "1 Jul 2017 / 1 Feb 2019",
    summary:
      "Baseline threshold of ₹20 lakh aggregate turnover (₹10 lakh in Manipur, Mizoram, Nagaland, and Tripura).",
  },
  NOTIF_10_2019: {
    id: "[RAG:GST-40L]",
    citation: "CBIC Notification No. 10/2019–Central Tax",
    date: "7 Mar 2019 (amended by Notif. 03/2022-CT, 31 Mar 2022)",
    effectiveFrom: "1 Apr 2019 / 1 Apr 2022",
    summary:
      "Higher ₹40 lakh limit applies only to exclusive intra-state supply of goods, excluding 10 states/UTs, Section 24 cases, and specified goods (ice cream, pan masala, tobacco, bricks/tiles).",
  },
  SEC24: {
    id: "[RAG:GST-SEC24]",
    citation: "CGST Act, 2017 — Section 24",
    date: "Enacted 12 Apr 2017",
    effectiveFrom: "1 Jul 2017",
    summary:
      "Compulsory GST registration regardless of turnover for inter-state taxable goods (unless specifically exempted), RCM liability, agents, casual/non-resident suppliers, and TCS e-commerce operators/sellers.",
  },
  NOTIF_10_2017_IT: {
    id: "[RAG:GST-ECO]",
    citation: "CBIC Notification No. 10/2017–Integrated Tax",
    date: "13 Oct 2017",
    effectiveFrom: "13 Oct 2017",
    summary:
      "Exempts inter-state suppliers of taxable services from compulsory Section 24(i) registration if all-India aggregate turnover is within ₹20 lakh (₹10 lakh in special category states).",
  },
  NOTIF_34_2023_CT: {
    id: "[RAG:GST-ECO]",
    citation: "CBIC Notification No. 34/2023–Central Tax",
    date: "31 Jul 2023",
    effectiveFrom: "1 Oct 2023",
    summary:
      "Allows small intra-state goods sellers on e-commerce operators to stay unregistered below the applicable threshold only if they have a PAN, obtain a GST portal enrolment number, make no inter-state supplies, and sell via ECO in only one state/UT.",
  },
};

export const DEFAULT_GST_FLAGS: GstProfileFlags = {
  interStateSupply: false,
  sellsViaEcommerce: false,
  hasEcoEnrolment: false,
  excludedGoods: false,
  reverseChargeOrAgent: false,
};

export function isSpecial10LState(stateName: string): boolean {
  const norm = stateName.trim().toLowerCase();
  return SPECIAL_10L_STATES.some((s) => s.toLowerCase() === norm);
}

export function isExcludedFrom40LState(stateName: string): boolean {
  const norm = stateName.trim().toLowerCase();
  return (
    isSpecial10LState(norm) ||
    EXCLUDED_20L_GOODS_STATES.some((s) => s.toLowerCase() === norm)
  );
}

export function formatLakhs(amount: number): string {
  if (amount >= 100000) {
    const lakhs = amount / 100000;
    return `₹${Number.isInteger(lakhs) ? lakhs : lakhs.toFixed(1)} Lakh`;
  }
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export function getBaseThresholdForState(
  stateName: string,
  supplyType: SupplyType,
  excludedGoods = false
): number {
  if (isSpecial10LState(stateName)) return 1000000;
  if (
    supplyType === "goods" &&
    !excludedGoods &&
    !isExcludedFrom40LState(stateName)
  ) {
    return 4000000;
  }
  return 2000000;
}

export function evaluateGstEligibility(facts: GstFacts): GstAssessment {
  const refs: GstReference[] = [GST_OFFICIAL_REFERENCES.SEC22];
  const reasons: string[] = [];
  const nextSteps: string[] = [];

  const special10 = isSpecial10LState(facts.stateName);
  const excluded40State = isExcludedFrom40LState(facts.stateName);
  const baseThreshold = getBaseThresholdForState(
    facts.stateName,
    facts.supplyType,
    facts.excludedGoods
  );
  const turnover = Math.max(0, Number.isFinite(facts.aggregateTurnover) ? facts.aggregateTurnover : 0);

  if (facts.supplyType === "goods") {
    refs.push(GST_OFFICIAL_REFERENCES.NOTIF_10_2019);
    if (special10) {
      reasons.push(
        `${facts.stateName} is a ₹10 Lakh Special Category State under Section 22(1) proviso (₹40L does not apply).`
      );
    } else if (excluded40State) {
      reasons.push(
        `${facts.stateName} is excluded from the ₹40 Lakh goods threshold under Notification No. 10/2019-CT, so ₹20 Lakh applies.`
      );
    } else if (facts.excludedGoods) {
      reasons.push(
        `Specified goods (ice cream, pan masala, tobacco, fly ash/building bricks, roofing tiles) are excluded from ₹40 Lakh under Notif. 10/2019-CT (amended 31 Mar 2022) — ₹20 Lakh applies.`
      );
    } else {
      reasons.push(
        `In ${facts.stateName || "your state"}, exclusive intra-state supply of non-excluded goods has a ₹40 Lakh threshold (Notif. 10/2019-CT).`
      );
    }
  } else if (facts.supplyType === "mixed") {
    reasons.push(
      `Mixed supply of goods and services is NOT "exclusive supply of goods", so the ₹40 Lakh threshold does not apply — ${formatLakhs(baseThreshold)} applies.`
    );
  } else {
    reasons.push(
      `For taxable services in ${facts.stateName || "your state"}, the Section 22(1) threshold is ${formatLakhs(baseThreshold)}.`
    );
  }

  // Section 24 compulsory registration triggers
  let compulsory = false;
  let verifyOnly = false;

  if (facts.reverseChargeOrAgent) {
    compulsory = true;
    refs.push(GST_OFFICIAL_REFERENCES.SEC24);
    reasons.push(
      "Reverse Charge (RCM), agent supply, or casual/non-resident taxable supply triggers compulsory registration under CGST Act Section 24 regardless of turnover."
    );
  }

  if (facts.interStateSupply) {
    refs.push(GST_OFFICIAL_REFERENCES.SEC24);
    if (facts.supplyType === "services") {
      refs.push(GST_OFFICIAL_REFERENCES.NOTIF_10_2017_IT);
      if (turnover > baseThreshold) {
        compulsory = true;
        reasons.push(
          `Inter-state supply of services above ${formatLakhs(baseThreshold)} all-India aggregate turnover requires registration.`
        );
      } else {
        reasons.push(
          `Inter-state services below ${formatLakhs(baseThreshold)} all-India aggregate turnover may qualify for exemption under Notif. 10/2017-IT (13 Oct 2017) — verify place-of-supply rules.`
        );
      }
    } else {
      compulsory = true;
      reasons.push(
        "Inter-state taxable supply of goods generally triggers compulsory registration under Section 24(i) regardless of turnover (narrow exception applies only to specified handicraft goods under Notif. 32/2017-IT)."
      );
    }
  }

  if (facts.sellsViaEcommerce) {
    refs.push(GST_OFFICIAL_REFERENCES.SEC24);
    refs.push(GST_OFFICIAL_REFERENCES.NOTIF_34_2023_CT);
    if (facts.supplyType === "goods" && !facts.interStateSupply && turnover <= baseThreshold) {
      if (facts.hasEcoEnrolment) {
        reasons.push(
          "Intra-state goods sales via an e-commerce operator below threshold may stay unregistered under Notif. 34/2023-CT (eff. 1 Oct 2023) provided you have a PAN, portal enrolment number, and sell via ECO in only one state/UT."
        );
      } else {
        verifyOnly = true;
        reasons.push(
          "Selling goods via an e-commerce operator (ECO) normally triggers Section 24(ix). To use the Notif. 34/2023-CT relief below threshold, you MUST obtain a GST portal enrolment number before making any ECO supply."
        );
        nextSteps.push(
          "Obtain an Enrolment Number on gst.gov.in using your PAN before listing goods on an e-commerce operator (Notif. 34/2023-CT)."
        );
      }
    } else if (facts.supplyType === "services" && !facts.interStateSupply && turnover <= baseThreshold) {
      reasons.push(
        "Note: Section 24(ix) exempts service suppliers through ECOs under Section 22 thresholds except notified Section 9(5) services — verify whether your platform deducts TCS or pays under Section 9(5)."
      );
      verifyOnly = true;
    } else {
      compulsory = true;
      reasons.push(
        "Selling through an e-commerce operator across states, as mixed goods+services, or above the threshold triggers compulsory GST registration under Section 24(ix)."
      );
    }
  }

  if (compulsory) {
    nextSteps.push(
      "Do NOT assume exemption based on low sales. Consult a CA or review registration requirements on gst.gov.in before dispatching taxable supplies."
    );
    return {
      status: "LIKELY_REQUIRED",
      headline: "GST Registration Likely Required",
      applicableThreshold: null,
      thresholdLabel: "Compulsory (no ₹ threshold)",
      reasons,
      nextSteps,
      references: refs,
    };
  }

  if (turnover > baseThreshold) {
    nextSteps.push(
      `Your aggregate turnover (${formatLakhs(turnover)}) exceeds ${formatLakhs(baseThreshold)}. Apply for GST registration within 30 days of crossing the limit on gst.gov.in.`
    );
    return {
      status: "LIKELY_REQUIRED",
      headline: `Exceeds ${formatLakhs(baseThreshold)} Threshold`,
      applicableThreshold: baseThreshold,
      thresholdLabel: formatLakhs(baseThreshold),
      reasons: [
        `Aggregate turnover (${formatLakhs(turnover)}) exceeds the ${formatLakhs(baseThreshold)} threshold for your state and supply type.`,
        ...reasons,
      ],
      nextSteps,
      references: refs,
    };
  }

  if (verifyOnly) {
    nextSteps.push(
      "Confirm ECO enrolment / Section 9(5) status and PAN rules with a CA or official GST portal before scaling."
    );
    return {
      status: "VERIFY_REQUIRED",
      headline: "Action Needed to Confirm Eligibility",
      applicableThreshold: baseThreshold,
      thresholdLabel: formatLakhs(baseThreshold),
      reasons,
      nextSteps,
      references: refs,
    };
  }

  if (turnover >= baseThreshold * 0.8) {
    nextSteps.push(
      `Monitor all-India aggregate turnover monthly (include exempt + taxable supplies under the same PAN). Track closely as you near ${formatLakhs(baseThreshold)}.`
    );
    return {
      status: "APPROACHING",
      headline: `Approaching ${formatLakhs(baseThreshold)} Limit`,
      applicableThreshold: baseThreshold,
      thresholdLabel: formatLakhs(baseThreshold),
      reasons,
      nextSteps,
      references: refs,
    };
  }

  nextSteps.push(
    "Keep PAN-wide aggregate turnover logs (including exempt + taxable sales) and re-check eligibility immediately if you add inter-state sales, e-commerce listings, or mixed goods+services."
  );
  return {
    status: "BELOW_THRESHOLD_CONDITIONAL",
    headline: `Below ${formatLakhs(baseThreshold)} (Conditional)`,
    applicableThreshold: baseThreshold,
    thresholdLabel: formatLakhs(baseThreshold),
    reasons,
    nextSteps,
    references: refs,
  };
}
