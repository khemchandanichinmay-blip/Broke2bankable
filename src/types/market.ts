export type MarketDataStatus = "verified" | "estimate" | "projected" | "unavailable";

export type AnalysisScope = "product" | "industry";

export type MarketTrendDirection =
  | "accelerating"
  | "stable"
  | "declining"
  | "uncertain";

export interface MarketAnalysisInput {
  analysisScope: AnalysisScope;
  industry: string;
  productName: string;
  businessDescription: string;
  country: string;
  state: string;
  city: string;
  targetCustomers: string;
  businessModel?: string;
  competitors?: string;
  startingCapital?: number;
}

export interface MarketSizeMetric {
  label: "TAM" | "SAM" | "SOM" | "Local Market";
  fullName: string;
  inrDisplay: string;
  usdDisplay: string;
  inrCrore: number | null;
  usdMillion: number | null;
  year: string;
  dataStatus: MarketDataStatus;
  methodology: string;
  assumptions: string[];
  sourceNote: string;
}

export interface MarketGrowthPoint {
  year: string;
  kind: "historical" | "current" | "projected";
  valueInrCrore: number | null;
  valueUsdMillion: number | null;
  yoyGrowthPct: number | null;
  dataStatus: MarketDataStatus;
  note: string;
}

export interface CompetitorEntry {
  name: string;
  offering: string;
  targetAudience: string;
  pricingModel: string;
  businessModel: string;
  strengths: string[];
  weaknesses: string[];
  competitiveAdvantage: string;
  marketPositioning: string;
  startupGap: string;
  dataStatus: MarketDataStatus;
  // Relative 0–100 qualitative map coordinates (not financials)
  affordabilityScore: number; // 0 = premium/expensive, 100 = budget-friendly
  focusScore: number; // 0 = broad mass-market, 100 = specialized niche
}

export interface OpportunityDimension {
  id:
    | "growth"
    | "demand"
    | "competition"
    | "barriers"
    | "profitability"
    | "local"
    | "scalability";
  label: string;
  score: number; // 0..100
  weightPct: number; // sums to 100
  ratingLabel: "Strong" | "Moderate" | "Challenging" | "Caution";
  reasoning: string;
}

export interface DemandTest {
  title: string;
  budgetRange: string;
  timeframe: string;
  steps: string;
  successSignal: string;
}

export interface MarketSource {
  title: string;
  publisher: string;
  publicationDate: string;
  url: string;
  category:
    | "government"
    | "regulator"
    | "research"
    | "company_report"
    | "publication"
    | "web";
  verifiedViaSearch: boolean;
}

export interface MarketAnalysisReport {
  id: string;
  generatedAt: string;
  modelUsed: string;
  groundingAvailable: boolean;
  dataQualityNote: string;
  dataLimitations: string[];
  fxRateInrPerUsd: number;
  input: MarketAnalysisInput;

  overview: {
    headline: string;
    executiveSummary: string;
    currentMarketSizeInr: string;
    currentMarketSizeUsd: string;
    currentMarketYear: string;
    currentMarketStatus: MarketDataStatus;
    productDemandVerdict: "Sufficient Demand" | "Niche / Emerging" | "Needs Validation" | "Crowded / Cautious";
    productDemandSummary: string;
  };

  marketSizing: {
    tam: MarketSizeMetric;
    sam: MarketSizeMetric;
    som: MarketSizeMetric;
    localMarket: MarketSizeMetric;
    estimationNotes: string;
  };

  growth: {
    trendDirection: MarketTrendDirection;
    trendExplanation: string;
    latestYoyPct: number | null;
    latestYoyPeriod: string;
    latestYoyStatus: MarketDataStatus;
    historicalCagrPct: number | null;
    historicalCagrPeriod: string;
    historicalCagrStatus: MarketDataStatus;
    forecastCagrPct: number | null;
    forecastCagrPeriod: string;
    forecastCagrStatus: MarketDataStatus;
    yoyVsCagrNote: string;
    series: MarketGrowthPoint[];
  };

  industryAnalysis: {
    overview: string;
    majorTrends: string[];
    emergingOpportunities: string[];
    customerDemandBehaviour: string;
    currentChallenges: string[];
    indiaRegulations: string[];
    techDevelopments: string[];
    entryBarriers: string[];
    seasonalPatterns: string;
    localDemandAssessment: string;
  };

  competitors: {
    summary: string;
    positioningNote: string;
    entries: CompetitorEntry[];
  };

  opportunityScore: {
    overallScore: number; // 0..100 weighted
    overallLabel: "Promising to Explore" | "Selective Opportunity" | "High-Effort Market" | "High-Risk Entry";
    methodologyNote: string;
    disclaimer: string;
    dimensions: OpportunityDimension[];
  };

  founderInsights: {
    bestCustomerSegment: string;
    recommendedGeography: string;
    entryPositioning: string;
    affordablePricingStrategy: string;
    differentiationStrategy: string;
    lowBudgetValidationStrategy: string;
    practicalDemandTests: DemandTest[];
    keyRisks: string[];
    capitalTierNote: string;
  };

  sources: MarketSource[];
}
