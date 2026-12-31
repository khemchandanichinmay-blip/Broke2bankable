import crypto from "crypto";
import type { GoogleGenAI } from "@google/genai";

const MARKET_MODEL = "gemini-helium";
const MARKET_TIMEOUT_MS = 75_000;

interface InteractionAnnotation {
  type?: string;
  url?: string;
  title?: string;
}

interface InteractionContentBlock {
  type?: string;
  text?: string;
  annotations?: InteractionAnnotation[];
}

interface InteractionStep {
  type?: string;
  content?: InteractionContentBlock[];
}

interface InteractionLike {
  output_text?: string;
  steps?: InteractionStep[];
}

export interface GroundedUrl {
  url: string;
  title: string;
}

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\u0000/g, "").trim().slice(0, maxLen);
}

function cleanStringList(value: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => cleanText(item, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function safeHttpUrl(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return "";
    }
    return parsed.toString();
  } catch {
    return "";
  }
}

function toFiniteNumberOrNull(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === "") return null;
  const num = Number(raw);
  return Number.isFinite(num) ? num : null;
}

function clampScore(raw: unknown, fallback = 50): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function normalizeStatus(
  raw: unknown,
  fallback: "verified" | "estimate" | "projected" | "unavailable" = "estimate"
): "verified" | "estimate" | "projected" | "unavailable" {
  if (
    raw === "verified" ||
    raw === "estimate" ||
    raw === "projected" ||
    raw === "unavailable"
  ) {
    return raw;
  }
  return fallback;
}

function extractTextAndCitations(interaction: InteractionLike): {
  text: string;
  citations: GroundedUrl[];
} {
  const citationsByUrl = new Map<string, GroundedUrl>();
  const textParts: string[] = [];

  if (Array.isArray(interaction.steps)) {
    for (const step of interaction.steps) {
      if (step?.type === "model_output" && Array.isArray(step.content)) {
        for (const block of step.content) {
          if (block?.type === "text") {
            if (typeof block.text === "string" && block.text.trim()) {
              textParts.push(block.text.trim());
            }
            if (Array.isArray(block.annotations)) {
              for (const ann of block.annotations) {
                if (ann?.type === "url_citation" && ann.url) {
                  const safeUrl = safeHttpUrl(ann.url);
                  if (safeUrl && !citationsByUrl.has(safeUrl)) {
                    citationsByUrl.set(safeUrl, {
                      url: safeUrl,
                      title: cleanText(ann.title, 180) || hostnameLabel(safeUrl),
                    });
                  }
                }
              }
            }
          }
        }
      }
    }
  }

  const text = (interaction.output_text?.trim() || textParts.join("\n").trim());
  return { text, citations: Array.from(citationsByUrl.values()) };
}

function hostnameLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "Web Source";
  }
}

function inferSourceCategory(
  url: string,
  publisher: string
): "government" | "regulator" | "research" | "company_report" | "publication" | "web" {
  const hay = `${url} ${publisher}`.toLowerCase();
  if (
    hay.includes(".gov.in") ||
    hay.includes(".nic.in") ||
    hay.includes("msme") ||
    hay.includes("dpiit") ||
    hay.includes("investindia") ||
    hay.includes("mospi") ||
    hay.includes("pib.gov") ||
    hay.includes("fssai")
  ) {
    return "government";
  }
  if (hay.includes("rbi.org") || hay.includes("sebi.gov") || hay.includes("nabard") || hay.includes("sidbi")) {
    return "regulator";
  }
  if (
    hay.includes("ibef") ||
    hay.includes("mckinsey") ||
    hay.includes("bain") ||
    hay.includes("deloitte") ||
    hay.includes("pwc") ||
    hay.includes("kpmg") ||
    hay.includes("nasscom") ||
    hay.includes("statista") ||
    hay.includes("grandviewresearch") ||
    hay.includes("imarc") ||
    hay.includes("euromonitor") ||
    hay.includes("redseer")
  ) {
    return "research";
  }
  if (hay.includes("annual report") || hay.includes("investor")) {
    return "company_report";
  }
  if (
    hay.includes("economictimes") ||
    hay.includes("livemint") ||
    hay.includes("business-standard") ||
    hay.includes("moneycontrol") ||
    hay.includes("yourstory") ||
    hay.includes("inc42") ||
    hay.includes("reuters")
  ) {
    return "publication";
  }
  return "web";
}

function extractJsonObject<T>(raw: string): T {
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    // Strip markdown fences or surrounding prose if present
  }
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = fenceMatch
    ? fenceMatch[1].trim()
    : trimmed.match(/(\{[\s\S]*\})/)?.[1]?.trim() || trimmed;
  const cleaned = candidate.replace(/,\s*([}\]])/g, "$1");
  return JSON.parse(cleaned) as T;
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_resolve, reject) => {
        timer = setTimeout(
          () =>
            reject(
              new Error(
                `Market research request timed out after ${Math.round(timeoutMs / 1000)}s.`
              )
            ),
          timeoutMs
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

const MARKET_REPORT_SCHEMA: Record<string, unknown> = {
  type: "object",
  properties: {
    dataQualityNote: { type: "string" },
    dataLimitations: { type: "array", items: { type: "string" } },
    fxRateInrPerUsd: { type: "number" },
    overview: {
      type: "object",
      properties: {
        headline: { type: "string" },
        executiveSummary: { type: "string" },
        currentMarketSizeInr: { type: "string" },
        currentMarketSizeUsd: { type: "string" },
        currentMarketYear: { type: "string" },
        currentMarketStatus: { type: "string" },
        productDemandVerdict: { type: "string" },
        productDemandSummary: { type: "string" },
      },
      required: [
        "headline",
        "executiveSummary",
        "currentMarketSizeInr",
        "currentMarketSizeUsd",
        "currentMarketYear",
        "currentMarketStatus",
        "productDemandVerdict",
        "productDemandSummary",
      ],
    },
    marketSizing: {
      type: "object",
      properties: {
        tam: {
          type: "object",
          properties: {
            inrDisplay: { type: "string" },
            usdDisplay: { type: "string" },
            inrCrore: { type: ["number", "null"] },
            usdMillion: { type: ["number", "null"] },
            year: { type: "string" },
            dataStatus: { type: "string" },
            methodology: { type: "string" },
            assumptions: { type: "array", items: { type: "string" } },
            sourceNote: { type: "string" },
          },
          required: ["inrDisplay", "usdDisplay", "year", "dataStatus", "methodology", "assumptions", "sourceNote"],
        },
        sam: {
          type: "object",
          properties: {
            inrDisplay: { type: "string" },
            usdDisplay: { type: "string" },
            inrCrore: { type: ["number", "null"] },
            usdMillion: { type: ["number", "null"] },
            year: { type: "string" },
            dataStatus: { type: "string" },
            methodology: { type: "string" },
            assumptions: { type: "array", items: { type: "string" } },
            sourceNote: { type: "string" },
          },
          required: ["inrDisplay", "usdDisplay", "year", "dataStatus", "methodology", "assumptions", "sourceNote"],
        },
        som: {
          type: "object",
          properties: {
            inrDisplay: { type: "string" },
            usdDisplay: { type: "string" },
            inrCrore: { type: ["number", "null"] },
            usdMillion: { type: ["number", "null"] },
            year: { type: "string" },
            dataStatus: { type: "string" },
            methodology: { type: "string" },
            assumptions: { type: "array", items: { type: "string" } },
            sourceNote: { type: "string" },
          },
          required: ["inrDisplay", "usdDisplay", "year", "dataStatus", "methodology", "assumptions", "sourceNote"],
        },
        localMarket: {
          type: "object",
          properties: {
            inrDisplay: { type: "string" },
            usdDisplay: { type: "string" },
            inrCrore: { type: ["number", "null"] },
            usdMillion: { type: ["number", "null"] },
            year: { type: "string" },
            dataStatus: { type: "string" },
            methodology: { type: "string" },
            assumptions: { type: "array", items: { type: "string" } },
            sourceNote: { type: "string" },
          },
          required: ["inrDisplay", "usdDisplay", "year", "dataStatus", "methodology", "assumptions", "sourceNote"],
        },
        estimationNotes: { type: "string" },
      },
      required: ["tam", "sam", "som", "localMarket", "estimationNotes"],
    },
    growth: {
      type: "object",
      properties: {
        trendDirection: { type: "string" },
        trendExplanation: { type: "string" },
        latestYoyPct: { type: ["number", "null"] },
        latestYoyPeriod: { type: "string" },
        latestYoyStatus: { type: "string" },
        historicalCagrPct: { type: ["number", "null"] },
        historicalCagrPeriod: { type: "string" },
        historicalCagrStatus: { type: "string" },
        forecastCagrPct: { type: ["number", "null"] },
        forecastCagrPeriod: { type: "string" },
        forecastCagrStatus: { type: "string" },
        yoyVsCagrNote: { type: "string" },
        series: {
          type: "array",
          items: {
            type: "object",
            properties: {
              year: { type: "string" },
              kind: { type: "string" },
              valueInrCrore: { type: ["number", "null"] },
              valueUsdMillion: { type: ["number", "null"] },
              yoyGrowthPct: { type: ["number", "null"] },
              dataStatus: { type: "string" },
              note: { type: "string" },
            },
            required: ["year", "kind", "dataStatus", "note"],
          },
        },
      },
      required: [
        "trendDirection",
        "trendExplanation",
        "latestYoyPeriod",
        "latestYoyStatus",
        "historicalCagrPeriod",
        "historicalCagrStatus",
        "forecastCagrPeriod",
        "forecastCagrStatus",
        "yoyVsCagrNote",
        "series",
      ],
    },
    industryAnalysis: {
      type: "object",
      properties: {
        overview: { type: "string" },
        majorTrends: { type: "array", items: { type: "string" } },
        emergingOpportunities: { type: "array", items: { type: "string" } },
        customerDemandBehaviour: { type: "string" },
        currentChallenges: { type: "array", items: { type: "string" } },
        indiaRegulations: { type: "array", items: { type: "string" } },
        techDevelopments: { type: "array", items: { type: "string" } },
        entryBarriers: { type: "array", items: { type: "string" } },
        seasonalPatterns: { type: "string" },
        localDemandAssessment: { type: "string" },
      },
      required: [
        "overview",
        "majorTrends",
        "emergingOpportunities",
        "customerDemandBehaviour",
        "currentChallenges",
        "indiaRegulations",
        "techDevelopments",
        "entryBarriers",
        "seasonalPatterns",
        "localDemandAssessment",
      ],
    },
    competitors: {
      type: "object",
      properties: {
        summary: { type: "string" },
        positioningNote: { type: "string" },
        entries: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              offering: { type: "string" },
              targetAudience: { type: "string" },
              pricingModel: { type: "string" },
              businessModel: { type: "string" },
              strengths: { type: "array", items: { type: "string" } },
              weaknesses: { type: "array", items: { type: "string" } },
              competitiveAdvantage: { type: "string" },
              marketPositioning: { type: "string" },
              startupGap: { type: "string" },
              dataStatus: { type: "string" },
              affordabilityScore: { type: "number" },
              focusScore: { type: "number" },
            },
            required: [
              "name",
              "offering",
              "targetAudience",
              "pricingModel",
              "businessModel",
              "strengths",
              "weaknesses",
              "competitiveAdvantage",
              "marketPositioning",
              "startupGap",
              "dataStatus",
              "affordabilityScore",
              "focusScore",
            ],
          },
        },
      },
      required: ["summary", "positioningNote", "entries"],
    },
    opportunityScore: {
      type: "object",
      properties: {
        methodologyNote: { type: "string" },
        dimensions: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              label: { type: "string" },
              score: { type: "number" },
              weightPct: { type: "number" },
              reasoning: { type: "string" },
            },
            required: ["id", "label", "score", "weightPct", "reasoning"],
          },
        },
      },
      required: ["methodologyNote", "dimensions"],
    },
    founderInsights: {
      type: "object",
      properties: {
        bestCustomerSegment: { type: "string" },
        recommendedGeography: { type: "string" },
        entryPositioning: { type: "string" },
        affordablePricingStrategy: { type: "string" },
        differentiationStrategy: { type: "string" },
        lowBudgetValidationStrategy: { type: "string" },
        practicalDemandTests: {
          type: "array",
          items: {
            type: "object",
            properties: {
              title: { type: "string" },
              budgetRange: { type: "string" },
              timeframe: { type: "string" },
              steps: { type: "string" },
              successSignal: { type: "string" },
            },
            required: ["title", "budgetRange", "timeframe", "steps", "successSignal"],
          },
        },
        keyRisks: { type: "array", items: { type: "string" } },
        capitalTierNote: { type: "string" },
      },
      required: [
        "bestCustomerSegment",
        "recommendedGeography",
        "entryPositioning",
        "affordablePricingStrategy",
        "differentiationStrategy",
        "lowBudgetValidationStrategy",
        "practicalDemandTests",
        "keyRisks",
        "capitalTierNote",
      ],
    },
    sources: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          publisher: { type: "string" },
          publicationDate: { type: "string" },
          url: { type: "string" },
        },
        required: ["title", "publisher", "publicationDate", "url"],
      },
    },
  },
  required: [
    "dataQualityNote",
    "dataLimitations",
    "fxRateInrPerUsd",
    "overview",
    "marketSizing",
    "growth",
    "industryAnalysis",
    "competitors",
    "opportunityScore",
    "founderInsights",
    "sources",
  ],
};

function scoreToRating(score: number): "Strong" | "Moderate" | "Challenging" | "Caution" {
  if (score >= 75) return "Strong";
  if (score >= 58) return "Moderate";
  if (score >= 42) return "Challenging";
  return "Caution";
}

function overallLabel(
  score: number
): "Promising to Explore" | "Selective Opportunity" | "High-Effort Market" | "High-Risk Entry" {
  if (score >= 75) return "Promising to Explore";
  if (score >= 58) return "Selective Opportunity";
  if (score >= 42) return "High-Effort Market";
  return "High-Risk Entry";
}

function validateVerdict(
  raw: unknown
): "Sufficient Demand" | "Niche / Emerging" | "Needs Validation" | "Crowded / Cautious" {
  if (
    raw === "Sufficient Demand" ||
    raw === "Niche / Emerging" ||
    raw === "Needs Validation" ||
    raw === "Crowded / Cautious"
  ) {
    return raw;
  }
  return "Needs Validation";
}

function validateTrend(
  raw: unknown
): "accelerating" | "stable" | "declining" | "uncertain" {
  if (raw === "accelerating" || raw === "stable" || raw === "declining" || raw === "uncertain") {
    return raw;
  }
  return "uncertain";
}

export interface RawMarketInput {
  analysisScope?: unknown;
  industry?: unknown;
  productName?: unknown;
  businessDescription?: unknown;
  country?: unknown;
  state?: unknown;
  city?: unknown;
  targetCustomers?: unknown;
  businessModel?: unknown;
  competitors?: unknown;
  startingCapital?: unknown;
}

export async function runMarketAnalysis(
  ai: GoogleGenAI,
  rawBody: RawMarketInput
) {
  const analysisScope: "product" | "industry" =
    rawBody.analysisScope === "industry" ? "industry" : "product";
  const industry = cleanText(rawBody.industry, 120);
  const productName = cleanText(rawBody.productName, 140);
  const businessDescription = cleanText(rawBody.businessDescription, 600);
  const country = cleanText(rawBody.country, 80) || "India";
  const state = cleanText(rawBody.state, 80);
  const city = cleanText(rawBody.city, 80);
  const targetCustomers = cleanText(rawBody.targetCustomers, 200);
  const businessModel = cleanText(rawBody.businessModel, 80);
  const competitors = cleanText(rawBody.competitors, 300);
  const capNum = Number(rawBody.startingCapital);
  const startingCapital =
    Number.isFinite(capNum) && capNum >= 100 && capNum <= 100_000_000
      ? Math.round(capNum)
      : undefined;

  if (!industry) {
    throw Object.assign(new Error("Please enter an industry to analyze."), {
      httpStatus: 400,
    });
  }
  if (analysisScope === "product" && !productName) {
    throw Object.assign(
      new Error("Please enter a product/service name, or switch scope to Entire Industry."),
      { httpStatus: 400 }
    );
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  const currentYear = new Date().getFullYear();

  const geoLabel = [city, state, country].filter(Boolean).join(", ");
  const systemInstruction = `You are a senior Indian market research analyst and lean-startup advisor for Broke2Bankable.
Today's date is ${todayStr} (current year ${currentYear}).

CRITICAL ACCURACY & ANTI-HALLUCINATION RULES:
1. Use Google Search grounding to retrieve real, recent published market data before writing your answer.
2. Prioritize official Indian government & regulatory sources (Ministry of MSME, RBI, DPIIT, Invest India, MoSPI, FSSAI, PIB, NABARD, SIDBI, IBEF), reputed industry research firms, and credible company annual reports or reputable Indian business publications.
3. NEVER fabricate exact market sizes, CAGR, YoY growth, competitor financials, revenue, market shares, pricing, or URLs.
   - If a specific figure is published by a credible source, label dataStatus: "verified".
   - If a figure is derived from published ratios / population / benchmarks (like local city/state market size or SOM), label dataStatus: "estimate" and clearly show the calculation in methodology + assumptions.
   - If a figure is a future forecast (next 3–5 years), label dataStatus: "projected".
   - If reliable data cannot be found (e.g., exact city-level size or undisclosed competitor pricing), state "Not publicly available" or "Unavailable" and set numeric fields to null and dataStatus: "unavailable".
4. ALWAYS distinguish Year-on-Year (YoY) growth (single-year % change from year t-1 to t) from CAGR (multi-year Compound Annual Growth Rate). Put them in their separate fields with exact year ranges (e.g. "2024–2025 YoY" vs "2020–2025 CAGR").
5. Provide growth.series spanning up to the last 5 historical years (where available), current year (${currentYear}), and next 3–5 projected years. Compute yoyGrowthPct accurately from consecutive series values whenever both exist.
6. In competitors.entries, provide 4–6 real competitors operating in ${geoLabel} / India relevant to this category (include user-listed competitors if provided). For pricingModel and businessModel, only state publicly available info; otherwise write "Not publicly disclosed". Do NOT invent revenue or market share percentages. Give qualitative affordabilityScore (0=premium, 100=budget) and focusScore (0=broad mass-market, 100=specialized niche) for positioning comparison.
7. In opportunityScore.dimensions, include EXACTLY 7 objects with ids: "growth" (weightPct 20), "demand" (weightPct 20), "competition" (weightPct 12), "barriers" (weightPct 10), "profitability" (weightPct 15), "local" (weightPct 13), "scalability" (weightPct 10). Score higher = more favorable for a lean new founder (e.g. lower barriers => higher "barriers" score; weaker entrenched competition => higher "competition" score). Explain every score with evidence.
8. In founderInsights, specifically prioritize founders operating with limited capital of ₹500 to ₹50,000${startingCapital ? ` (this founder has ₹${startingCapital.toLocaleString("en-IN")})` : ""}. Provide EXACTLY 3 practical, concrete demand tests achievable under low budget before investing heavily.
9. In sources, ONLY include real URLs returned by search results or well-known official URLs you verified via search. Never invent fake URLs or deep links.
10. Return strictly valid JSON matching the requested schema. No markdown commentary outside the JSON.`;

  const userPrompt = [
    `Analysis Scope: ${analysisScope === "product" ? "Specific Product/Service within Industry" : "Entire Industry Overview"}`,
    `Industry: ${industry}`,
    productName ? `Product / Service Name: ${productName}` : "",
    businessDescription ? `Business Description / Problem Solved: ${businessDescription}` : "",
    `Target Geography: ${geoLabel}`,
    targetCustomers ? `Target Customers: ${targetCustomers}` : "Target Customers: General Indian market segments",
    businessModel ? `Preferred Business Model: ${businessModel}` : "",
    competitors ? `User-Mentioned Competitors: ${competitors}` : "",
    startingCapital ? `Founder Starting Capital: ₹${startingCapital.toLocaleString("en-IN")}` : "Founder Starting Capital Focus: ₹500 to ₹50,000 (lean first-time founder)",
    ``,
    `Research the market size (INR and USD, plus local ${city || state || country} estimate), historical YoY growth (last 5 years where available), 3–5 year projected growth, separate historical & forecast CAGR, India-specific regulations/policies, real competitors, 7-dimension opportunity score, founder actionable insights, and verifiable sources. State exact INR/USD exchange rate used (recent rate ~84–88 INR/USD).`,
  ]
    .filter(Boolean)
    .join("\n");

  let interaction: InteractionLike;
  let usedSchemaMode = true;

  try {
    interaction = (await withTimeout(
      ai.interactions.create({
        model: MARKET_MODEL,
        system_instruction: systemInstruction,
        input: userPrompt,
        tools: [{ type: "google_search" }],
        store: false,
        generation_config: { thinking_level: "medium" },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: MARKET_REPORT_SCHEMA,
        },
      }),
      MARKET_TIMEOUT_MS
    )) as unknown as InteractionLike;
  } catch (firstErr) {
    const msg = (firstErr instanceof Error ? firstErr.message : String(firstErr)).toLowerCase();
    // If API rejects combining google_search + JSON schema, fall back to google_search + strict JSON prompt
    if (
      msg.includes("response_format") ||
      msg.includes("json") ||
      msg.includes("schema") ||
      msg.includes("400") ||
      msg.includes("invalid_argument")
    ) {
      if (msg.includes("api_key_invalid") || msg.includes("permission_denied")) {
        throw firstErr;
      }
      usedSchemaMode = false;
      interaction = (await withTimeout(
        ai.interactions.create({
          model: MARKET_MODEL,
          system_instruction:
            systemInstruction +
            `\n\nOutput MUST be a single raw JSON object with top-level keys: dataQualityNote, dataLimitations, fxRateInrPerUsd, overview, marketSizing (tam, sam, som, localMarket, estimationNotes), growth (trendDirection, trendExplanation, latestYoyPct, latestYoyPeriod, latestYoyStatus, historicalCagrPct, historicalCagrPeriod, historicalCagrStatus, forecastCagrPct, forecastCagrPeriod, forecastCagrStatus, yoyVsCagrNote, series), industryAnalysis, competitors (summary, positioningNote, entries), opportunityScore (methodologyNote, dimensions), founderInsights, sources.`,
          input: userPrompt,
          tools: [{ type: "google_search" }],
          store: false,
          generation_config: { thinking_level: "medium" },
        }),
        MARKET_TIMEOUT_MS
      )) as unknown as InteractionLike;
    } else {
      throw firstErr;
    }
  }

  const { text: rawText, citations } = extractTextAndCitations(interaction);
  if (!rawText) {
    throw Object.assign(
      new Error("Live market research returned an empty response. Please try again."),
      { httpStatus: 502 }
    );
  }

  const parsed = extractJsonObject<Record<string, unknown>>(rawText);
  if (!parsed || typeof parsed !== "object" || !parsed.overview || !parsed.marketSizing) {
    throw Object.assign(
      new Error("Market research response was incomplete. Please retry."),
      { httpStatus: 502 }
    );
  }

  const fxRaw = Number(parsed.fxRateInrPerUsd);
  const fxRateInrPerUsd =
    Number.isFinite(fxRaw) && fxRaw >= 50 && fxRaw <= 150 ? Number(fxRaw.toFixed(2)) : 85.5;

  const ov = (parsed.overview as Record<string, unknown>) || {};
  const ms = (parsed.marketSizing as Record<string, unknown>) || {};
  const gr = (parsed.growth as Record<string, unknown>) || {};
  const ind = (parsed.industryAnalysis as Record<string, unknown>) || {};
  const comp = (parsed.competitors as Record<string, unknown>) || {};
  const opp = (parsed.opportunityScore as Record<string, unknown>) || {};
  const fi = (parsed.founderInsights as Record<string, unknown>) || {};

  const normalizeSize = (
    raw: unknown,
    label: "TAM" | "SAM" | "SOM" | "Local Market",
    fullName: string
  ) => {
    const obj = (raw as Record<string, unknown>) || {};
    const inrCrore = toFiniteNumberOrNull(obj.inrCrore);
    const usdMillion = toFiniteNumberOrNull(obj.usdMillion);
    return {
      label,
      fullName,
      inrDisplay: cleanText(obj.inrDisplay, 120) || "Data unavailable",
      usdDisplay: cleanText(obj.usdDisplay, 120) || "Data unavailable",
      inrCrore: inrCrore !== null && inrCrore >= 0 ? inrCrore : null,
      usdMillion: usdMillion !== null && usdMillion >= 0 ? usdMillion : null,
      year: cleanText(obj.year, 40) || String(currentYear),
      dataStatus: normalizeStatus(obj.dataStatus, "estimate"),
      methodology: cleanText(obj.methodology, 600) || "Estimation methodology not provided.",
      assumptions: cleanStringList(obj.assumptions, 6, 260),
      sourceNote: cleanText(obj.sourceNote, 260) || "Based on grounded search estimates.",
    };
  };

  // Normalize growth series
  const rawSeries = Array.isArray(gr.series) ? gr.series : [];
  const series = rawSeries
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .slice(0, 14)
    .map((item) => {
      const kind: "historical" | "current" | "projected" =
        item.kind === "historical" || item.kind === "current" || item.kind === "projected"
          ? item.kind
          : "estimate" === item.dataStatus
            ? "historical"
            : "projected";
      const valInr = toFiniteNumberOrNull(item.valueInrCrore);
      const valUsd = toFiniteNumberOrNull(item.valueUsdMillion);
      const yoy = toFiniteNumberOrNull(item.yoyGrowthPct);
      return {
        year: cleanText(item.year, 16) || String(currentYear),
        kind,
        valueInrCrore: valInr !== null && valInr >= 0 ? Number(valInr.toFixed(2)) : null,
        valueUsdMillion: valUsd !== null && valUsd >= 0 ? Number(valUsd.toFixed(2)) : null,
        yoyGrowthPct: yoy !== null && yoy >= -95 && yoy <= 300 ? Number(yoy.toFixed(1)) : null,
        dataStatus: normalizeStatus(
          item.dataStatus,
          kind === "projected" ? "projected" : "estimate"
        ),
        note: cleanText(item.note, 220),
      };
    });

  // Backfill YoY from consecutive series values only if missing and both values are valid positive numbers
  for (let i = 1; i < series.length; i++) {
    const prev = series[i - 1].valueInrCrore;
    const curr = series[i].valueInrCrore;
    if (series[i].yoyGrowthPct === null && prev !== null && prev > 0 && curr !== null) {
      series[i].yoyGrowthPct = Number((((curr - prev) / prev) * 100).toFixed(1));
    }
  }

  // Normalize competitors
  const rawCompetitors = Array.isArray(comp.entries) ? comp.entries : [];
  const competitorEntries = rawCompetitors
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .slice(0, 8)
    .map((item) => ({
      name: cleanText(item.name, 100) || "Competitor",
      offering: cleanText(item.offering, 260) || "Not publicly detailed",
      targetAudience: cleanText(item.targetAudience, 180) || "General consumers",
      pricingModel: cleanText(item.pricingModel, 200) || "Not publicly disclosed",
      businessModel: cleanText(item.businessModel, 100) || "Not disclosed",
      strengths: cleanStringList(item.strengths, 4, 180),
      weaknesses: cleanStringList(item.weaknesses, 4, 180),
      competitiveAdvantage: cleanText(item.competitiveAdvantage, 240) || "—",
      marketPositioning: cleanText(item.marketPositioning, 240) || "—",
      startupGap: cleanText(item.startupGap, 260) || "Opportunity requires local discovery",
      dataStatus: normalizeStatus(item.dataStatus, "estimate"),
      affordabilityScore: clampScore(item.affordabilityScore, 50),
      focusScore: clampScore(item.focusScore, 50),
    }));

  // Normalize 7 Opportunity Score dimensions and compute deterministic weighted score
  const DEFAULT_DIMS: Array<{
    id:
      | "growth"
      | "demand"
      | "competition"
      | "barriers"
      | "profitability"
      | "local"
      | "scalability";
    label: string;
    weightPct: number;
  }> = [
    { id: "growth", label: "Market Growth Potential", weightPct: 20 },
    { id: "demand", label: "Customer Demand", weightPct: 20 },
    { id: "competition", label: "Competition Intensity (Ease)", weightPct: 12 },
    { id: "barriers", label: "Entry Barriers (Accessibility)", weightPct: 10 },
    { id: "profitability", label: "Profitability Potential", weightPct: 15 },
    { id: "local", label: "Local Market Opportunity", weightPct: 13 },
    { id: "scalability", label: "Scalability", weightPct: 10 },
  ];

  const rawDims = Array.isArray(opp.dimensions) ? opp.dimensions : [];
  const dimById = new Map<string, Record<string, unknown>>();
  for (const d of rawDims) {
    if (d && typeof d === "object" && typeof (d as Record<string, unknown>).id === "string") {
      dimById.set(String((d as Record<string, unknown>).id), d as Record<string, unknown>);
    }
  }

  const dimensions = DEFAULT_DIMS.map((def) => {
    const match = dimById.get(def.id);
    const score = clampScore(match?.score, 50);
    return {
      id: def.id,
      label: cleanText(match?.label, 60) || def.label,
      score,
      weightPct: def.weightPct,
      ratingLabel: scoreToRating(score),
      reasoning:
        cleanText(match?.reasoning, 340) ||
        "Assessment based on available industry signals; validate locally before investing.",
    };
  });

  const weightedSum = dimensions.reduce((sum, d) => sum + d.score * d.weightPct, 0);
  const overallScore = Math.round(weightedSum / 100);

  // Merge real search-grounded citations with model-cited sources (strictly http/https only)
  const citedUrlsSet = new Set(citations.map((c) => c.url));
  const sourcesByUrl = new Map<
    string,
    {
      title: string;
      publisher: string;
      publicationDate: string;
      url: string;
      category: "government" | "regulator" | "research" | "company_report" | "publication" | "web";
      verifiedViaSearch: boolean;
    }
  >();

  // Prioritize real url_citation entries returned directly by Google Search grounding
  for (const c of citations) {
    sourcesByUrl.set(c.url, {
      title: c.title,
      publisher: hostnameLabel(c.url),
      publicationDate: "See source",
      url: c.url,
      category: inferSourceCategory(c.url, c.title),
      verifiedViaSearch: true,
    });
  }

  const modelSources = Array.isArray(parsed.sources) ? parsed.sources : [];
  for (const s of modelSources) {
    if (!s || typeof s !== "object") continue;
    const obj = s as Record<string, unknown>;
    const url = safeHttpUrl(obj.url);
    if (!url) continue;
    const title = cleanText(obj.title, 180) || hostnameLabel(url);
    const publisher = cleanText(obj.publisher, 100) || hostnameLabel(url);
    const pubDate = cleanText(obj.publicationDate, 50) || "Date unlisted";
    const existing = sourcesByUrl.get(url);
    if (existing) {
      sourcesByUrl.set(url, {
        ...existing,
        title: title.length > existing.title.length ? title : existing.title,
        publisher,
        publicationDate: pubDate,
        category: inferSourceCategory(url, publisher),
        verifiedViaSearch: true,
      });
    } else if (sourcesByUrl.size < 18) {
      sourcesByUrl.set(url, {
        title,
        publisher,
        publicationDate: pubDate,
        url,
        category: inferSourceCategory(url, publisher),
        verifiedViaSearch: citedUrlsSet.has(url),
      });
    }
  }

  const sources = Array.from(sourcesByUrl.values())
    .sort((a, b) => Number(b.verifiedViaSearch) - Number(a.verifiedViaSearch))
    .slice(0, 18);

  const rawTests = Array.isArray(fi.practicalDemandTests) ? fi.practicalDemandTests : [];
  const practicalDemandTests = rawTests
    .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === "object"))
    .slice(0, 3)
    .map((t) => ({
      title: cleanText(t.title, 120) || "Low-cost validation test",
      budgetRange: cleanText(t.budgetRange, 60) || "₹500–₹2,000",
      timeframe: cleanText(t.timeframe, 60) || "7 days",
      steps: cleanText(t.steps, 400) || "Run a small local pilot and track paid commitments.",
      successSignal: cleanText(t.successSignal, 220) || "Repeat paid demand or pre-orders.",
    }));

  const report = {
    id: `mkt_${crypto.randomBytes(6).toString("hex")}`,
    generatedAt: new Date().toISOString(),
    modelUsed: usedSchemaMode ? MARKET_MODEL : `${MARKET_MODEL} (search-json)`,
    groundingAvailable: citations.length > 0,
    dataQualityNote:
      cleanText(parsed.dataQualityNote, 400) ||
      (citations.length > 0
        ? "Report grounded in live Google Search sources. Local estimates and forward projections are labeled separately."
        : "No direct web citation annotations were returned; treat figures as estimates and cross-check official portals."),
    dataLimitations: cleanStringList(parsed.dataLimitations, 8, 260),
    fxRateInrPerUsd,
    input: {
      analysisScope,
      industry,
      productName,
      businessDescription,
      country,
      state,
      city,
      targetCustomers,
      businessModel: businessModel || undefined,
      competitors: competitors || undefined,
      startingCapital,
    },
    overview: {
      headline: cleanText(ov.headline, 180) || `${productName || industry} in ${geoLabel}`,
      executiveSummary: cleanText(ov.executiveSummary, 900) || "Summary unavailable.",
      currentMarketSizeInr: cleanText(ov.currentMarketSizeInr, 100) || "Data unavailable",
      currentMarketSizeUsd: cleanText(ov.currentMarketSizeUsd, 100) || "Data unavailable",
      currentMarketYear: cleanText(ov.currentMarketYear, 30) || String(currentYear),
      currentMarketStatus: normalizeStatus(ov.currentMarketStatus, "estimate"),
      productDemandVerdict: validateVerdict(ov.productDemandVerdict),
      productDemandSummary: cleanText(ov.productDemandSummary, 600) || "",
    },
    marketSizing: {
      tam: normalizeSize(ms.tam, "TAM", "Total Addressable Market"),
      sam: normalizeSize(ms.sam, "SAM", "Serviceable Available Market"),
      som: normalizeSize(ms.som, "SOM", "Serviceable Obtainable Market"),
      localMarket: normalizeSize(
        ms.localMarket,
        "Local Market",
        city ? `${city} Local Market` : state ? `${state} State Market` : `${country} Local Context`
      ),
      estimationNotes: cleanText(ms.estimationNotes, 700) || "",
    },
    growth: {
      trendDirection: validateTrend(gr.trendDirection),
      trendExplanation: cleanText(gr.trendExplanation, 500) || "",
      latestYoyPct: toFiniteNumberOrNull(gr.latestYoyPct),
      latestYoyPeriod: cleanText(gr.latestYoyPeriod, 60) || `${currentYear - 1}–${currentYear} YoY`,
      latestYoyStatus: normalizeStatus(gr.latestYoyStatus, "estimate"),
      historicalCagrPct: toFiniteNumberOrNull(gr.historicalCagrPct),
      historicalCagrPeriod: cleanText(gr.historicalCagrPeriod, 60) || `${currentYear - 5}–${currentYear} CAGR`,
      historicalCagrStatus: normalizeStatus(gr.historicalCagrStatus, "estimate"),
      forecastCagrPct: toFiniteNumberOrNull(gr.forecastCagrPct),
      forecastCagrPeriod: cleanText(gr.forecastCagrPeriod, 60) || `${currentYear}–${currentYear + 5} Projected CAGR`,
      forecastCagrStatus: normalizeStatus(gr.forecastCagrStatus, "projected"),
      yoyVsCagrNote:
        cleanText(gr.yoyVsCagrNote, 320) ||
        "YoY growth measures single-year change between two consecutive years, while CAGR measures the smoothed annualized growth rate across multiple years.",
      series,
    },
    industryAnalysis: {
      overview: cleanText(ind.overview, 900) || "",
      majorTrends: cleanStringList(ind.majorTrends, 8, 280),
      emergingOpportunities: cleanStringList(ind.emergingOpportunities, 8, 280),
      customerDemandBehaviour: cleanText(ind.customerDemandBehaviour, 700) || "",
      currentChallenges: cleanStringList(ind.currentChallenges, 8, 280),
      indiaRegulations: cleanStringList(ind.indiaRegulations, 8, 300),
      techDevelopments: cleanStringList(ind.techDevelopments, 8, 280),
      entryBarriers: cleanStringList(ind.entryBarriers, 8, 280),
      seasonalPatterns: cleanText(ind.seasonalPatterns, 450) || "",
      localDemandAssessment: cleanText(ind.localDemandAssessment, 600) || "",
    },
    competitors: {
      summary: cleanText(comp.summary, 600) || "",
      positioningNote: cleanText(comp.positioningNote, 450) || "",
      entries: competitorEntries,
    },
    opportunityScore: {
      overallScore,
      overallLabel: overallLabel(overallScore),
      methodologyNote:
        cleanText(opp.methodologyNote, 450) ||
        "Weighted across 7 founder-relevant factors: Growth (20%), Demand (20%), Profitability (15%), Local Opportunity (13%), Competition Ease (12%), Entry Accessibility (10%), Scalability (10%).",
      disclaimer:
        "This score is a structured research synthesis to help evaluate whether to test the market — it is not a guarantee or prediction of business success.",
      dimensions,
    },
    founderInsights: {
      bestCustomerSegment: cleanText(fi.bestCustomerSegment, 320) || "",
      recommendedGeography: cleanText(fi.recommendedGeography, 320) || "",
      entryPositioning: cleanText(fi.entryPositioning, 360) || "",
      affordablePricingStrategy: cleanText(fi.affordablePricingStrategy, 360) || "",
      differentiationStrategy: cleanText(fi.differentiationStrategy, 360) || "",
      lowBudgetValidationStrategy: cleanText(fi.lowBudgetValidationStrategy, 500) || "",
      practicalDemandTests,
      keyRisks: cleanStringList(fi.keyRisks, 8, 280),
      capitalTierNote:
        cleanText(fi.capitalTierNote, 360) ||
        "Tailored for lean Indian founders starting between ₹500 and ₹50,000 before raising external grants or debt.",
    },
    sources,
  };

  return report;
}
