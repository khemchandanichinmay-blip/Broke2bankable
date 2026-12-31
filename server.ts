import dotenv from "dotenv";
dotenv.config();

import crypto from "crypto";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";
import { runMarketAnalysis } from "./server/marketAnalyze.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === "production";
const PRIMARY_MODEL = "gemini-3.5-flash-lite";
const FALLBACK_MODEL = "gemini-helium";
const RECEIPTS_FILE = path.resolve(__dirname, "x402_receipts.json");
const DEMO_RECEIPTS_FILE = path.resolve(__dirname, "x402_receipts_demo.json");

type ReceiptMode = "real" | "demo";

function resolveMode(raw?: unknown): ReceiptMode {
  return raw === "demo" ? "demo" : "real";
}

function receiptsFileForMode(mode: ReceiptMode): string {
  return mode === "demo" ? DEMO_RECEIPTS_FILE : RECEIPTS_FILE;
}

const ALLOWED_LANGS = new Set(["en", "hi", "ta", "bn"]);
const ALLOWED_CATEGORIES = new Set(["food", "craft", "services", "agri", "apparel"]);
const ALLOWED_SUPPLY_TYPES = new Set(["goods", "services", "mixed"]);
const ALLOWED_SCHEMES = new Set(["NIDHI-PRAYAS", "MUDRA-SHISHU", "PMEGP", "SISFS"]);
const ALLOWED_STAGES = new Set(["idea", "prototype", "early_sales"]);
const SOURCE_ID_RE = /^[a-zA-Z0-9_-]{2,64}$/;
const RECEIPT_ID_RE = /^X402_[A-F0-9]{12}$/;

// In-memory rate-limit windows (cleaned up lazily per call)
const x402RateLog: Map<string, number[]> = new Map();
const aiRateLog: Map<string, number[]> = new Map();

function checkRateLimit(
  bucketMap: Map<string, number[]>,
  key: string,
  maxRequests: number,
  windowMs: number
): boolean {
  const now = Date.now();
  const recent = (bucketMap.get(key) || []).filter((ts) => now - ts < windowMs);
  if (recent.length >= maxRequests) {
    bucketMap.set(key, recent);
    return false;
  }
  recent.push(now);
  bucketMap.set(key, recent);
  if (bucketMap.size > 500) {
    for (const [k, list] of bucketMap.entries()) {
      const alive = list.filter((ts) => now - ts < windowMs);
      if (alive.length === 0) bucketMap.delete(k);
      else bucketMap.set(k, alive);
    }
  }
  return true;
}

function getClientKey(req: express.Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim().slice(0, 64);
  }
  return (req.socket?.remoteAddress || "local").slice(0, 64);
}

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\u0000/g, "").trim().slice(0, maxLen);
}

function cleanStringArray(value: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => cleanText(item, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function isInsideDir(targetPath: string, baseDir: string): boolean {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(targetPath);
  return resolvedTarget.startsWith(resolvedBase + path.sep);
}

function safeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, "utf8"), Buffer.from(b, "utf8"));
  } catch {
    return false;
  }
}

interface StoredReceipt {
  receiptId: string;
  sourceId: string;
  sourceTitle: string;
  provider: string;
  priceRupees: number;
  priorProb: number;
  posteriorProb: number;
  signal: "FAVORABLE" | "CAUTIOUS";
  dataPayload: string;
  purchasedAt: string;
  signatureHash: string;
}

function readReceipts(mode: ReceiptMode = "real"): StoredReceipt[] {
  const filePath = receiptsFileForMode(mode);
  if (!isInsideDir(filePath, __dirname)) return [];
  try {
    if (!fs.existsSync(filePath)) return [];
    const raw = fs.readFileSync(filePath, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeReceipts(receipts: StoredReceipt[], mode: ReceiptMode = "real"): void {
  const filePath = receiptsFileForMode(mode);
  if (!isInsideDir(filePath, __dirname)) {
    throw new Error("Invalid ledger path.");
  }
  const tmpPath = `${filePath}.${crypto.randomBytes(6).toString("hex")}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(receipts, null, 2), {
    encoding: "utf8",
    mode: 0o600,
  });
  fs.renameSync(tmpPath, filePath);
}

let cachedAiClient: GoogleGenAI | null = null;
let cachedApiKey: string | null = null;

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || "";
  if (!apiKey) return null;
  if (cachedAiClient && cachedApiKey === apiKey) return cachedAiClient;
  cachedApiKey = apiKey;
  cachedAiClient = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
  return cachedAiClient;
}

function isRetryableError(err: unknown): boolean {
  const raw = (err instanceof Error ? err.message : String(err)).toLowerCase();
  if (
    raw.includes("api_key_invalid") ||
    raw.includes("permission_denied") ||
    raw.includes("403")
  ) {
    return false;
  }
  return (
    raw.includes("429") ||
    raw.includes("resource_exhausted") ||
    raw.includes("500") ||
    raw.includes("502") ||
    raw.includes("503") ||
    raw.includes("504") ||
    raw.includes("unavailable") ||
    raw.includes("internal") ||
    raw.includes("timeout") ||
    raw.includes("timed out") ||
    raw.includes("econnreset") ||
    raw.includes("fetch failed") ||
    raw.includes("network") ||
    raw.includes("overloaded")
  );
}

function isNotFoundError(err: unknown): boolean {
  const raw = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return raw.includes("not_found") || raw.includes("404");
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_resolve, reject) => {
        timer = setTimeout(
          () => reject(new Error(`AI request timed out after ${Math.round(timeoutMs / 1000)}s.`)),
          timeoutMs
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

interface InteractionTextStep {
  type?: string;
  content?: Array<{ type?: string; text?: string }>;
}

interface InteractionLike {
  output_text?: string;
  steps?: InteractionTextStep[];
}

function extractInteractionText(interaction: InteractionLike): string {
  const direct = interaction.output_text?.trim();
  if (direct) return direct;
  if (!Array.isArray(interaction.steps)) return "";
  const parts: string[] = [];
  for (const step of interaction.steps) {
    if (step?.type === "model_output" && Array.isArray(step.content)) {
      for (const block of step.content) {
        if (block?.type === "text" && typeof block.text === "string" && block.text.trim()) {
          parts.push(block.text.trim());
        }
      }
    }
  }
  return parts.join("\n").trim();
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

async function runInteractionWithFallback(params: {
  ai: GoogleGenAI;
  input: string;
  system_instruction: string;
  response_format?: {
    type: "text";
    mime_type: "application/json";
    schema: Record<string, unknown>;
  };
  primaryTimeoutMs?: number;
  fallbackTimeoutMs?: number;
}): Promise<{ text: string; modelUsed: string; attempts: number }> {
  const primaryTimeoutMs = params.primaryTimeoutMs ?? 20_000;
  const fallbackTimeoutMs = params.fallbackTimeoutMs ?? 45_000;
  let lastErr: unknown = null;
  let attempts = 0;

  // Attempt primary model up to 2 times with exponential backoff on retryable errors
  for (let i = 1; i <= 2; i++) {
    attempts += 1;
    try {
      const interaction = await withTimeout(
        params.ai.interactions.create({
          model: PRIMARY_MODEL,
          system_instruction: params.system_instruction,
          input: params.input,
          store: false,
          generation_config: { thinking_level: "minimal" },
          ...(params.response_format
            ? { response_format: params.response_format }
            : {}),
        }),
        primaryTimeoutMs
      );
      const text = extractInteractionText(interaction as unknown as InteractionLike);
      if (!text) {
        throw new Error("Empty model response returned.");
      }
      return { text, modelUsed: PRIMARY_MODEL, attempts };
    } catch (err) {
      lastErr = err;
      const retryable = isRetryableError(err) || (err instanceof Error && err.message.includes("Empty model response"));
      if (isNotFoundError(err) || !retryable) {
        break;
      }
      if (i < 2) {
        const delayMs = 600 * i + Math.floor(Math.random() * 250);
        await sleep(delayMs);
      }
    }
  }

  // Fallback to secondary model if primary failed due to transient issue or model not found
  if (
    isNotFoundError(lastErr) ||
    isRetryableError(lastErr) ||
    (lastErr instanceof Error && lastErr.message.includes("Empty model response"))
  ) {
    attempts += 1;
    const interaction = await withTimeout(
      params.ai.interactions.create({
        model: FALLBACK_MODEL,
        system_instruction: params.system_instruction,
        input: params.input,
        store: false,
        generation_config: { thinking_level: "minimal" },
        ...(params.response_format
          ? { response_format: params.response_format }
          : {}),
      }),
      fallbackTimeoutMs
    );
    const text = extractInteractionText(interaction as unknown as InteractionLike);
    if (!text) {
      throw new Error("Model returned an empty response after retry.");
    }
    return { text, modelUsed: FALLBACK_MODEL, attempts };
  }

  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}

function getLanguageName(lang: string): string {
  switch (lang) {
    case "hi":
      return "Hindi (natural Hinglish or Devanagari matching the founder's message)";
    case "ta":
      return "Tamil (clear natural Tamil in Tamil script with simple English business terms where helpful)";
    case "bn":
      return "Bengali (clear natural Bengali in Bengali script with simple English business terms where helpful)";
    default:
      return "English (warm, crisp Indian startup founder tone)";
  }
}

function extractApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();
  if (lower.includes("api_key_invalid") || lower.includes("not configured")) {
    return {
      status: 400,
      message: "Check your Gemini API key in Settings > Secrets.",
    };
  }
  if (lower.includes("permission_denied") || lower.includes("403")) {
    return {
      status: 403,
      message: "Gemini API access denied. Verify your key in Settings > Secrets.",
    };
  }
  if (lower.includes("resource_exhausted") || lower.includes("429")) {
    return {
      status: 429,
      message: "Gemini API rate limit reached. Try again shortly or upgrade key quota in Settings > Secrets.",
    };
  }
  if (lower.includes("not_found") || lower.includes("404")) {
    return {
      status: 404,
      message: "Configured Gemini model was not found. Please retry shortly.",
    };
  }
  if (lower.includes("timed out") || lower.includes("timeout")) {
    return {
      status: 504,
      message: "AI request timed out. Please try again in a moment.",
    };
  }
  if (lower.includes("empty model response") || lower.includes("empty response")) {
    return {
      status: 502,
      message: "AI returned an empty reply. Please retry.",
    };
  }
  if (lower.includes("json")) {
    return {
      status: 502,
      message: "AI returned an invalid structured response. Please retry.",
    };
  }
  return { status: 500, message: raw || "Unexpected AI service error." };
}

async function createServer() {
  const app = express();
  app.disable("x-powered-by");

  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "camera=(), geolocation=(), microphone=(self)");
    next();
  });

  app.use(express.json({ limit: "256kb" }));

  // Cleanly handle malformed or oversized JSON bodies without exposing stack traces
  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      if (err instanceof SyntaxError && "body" in err) {
        res.status(400).json({ error: "Invalid JSON request body." });
        return;
      }
      if (
        typeof err === "object" &&
        err !== null &&
        ((err as { type?: unknown }).type === "entity.too.large" ||
          (err as { status?: unknown }).status === 413)
      ) {
        res.status(413).json({ error: "Request body is too large (max 256 KB)." });
        return;
      }
      next(err);
    }
  );

  app.get("/api/health", (_req, res) => {
    const receipts = readReceipts("real");
    res.json({
      status: "ok",
      x402ReceiptsCount: receipts.length,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      primaryModel: PRIMARY_MODEL,
      fallbackModel: FALLBACK_MODEL,
    });
  });

  app.get("/api/export/zip", (_req, res) => {
    const zipPath = path.resolve(__dirname, "broke2bankable-code.zip");
    if (!isInsideDir(zipPath, __dirname) || !fs.existsSync(zipPath)) {
      res.status(404).json({ error: "ZIP archive not found." });
      return;
    }
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.download(zipPath, "broke2bankable-code.zip");
  });

  app.get("/api/export/pdf", (_req, res) => {
    const pdfPath = path.resolve(__dirname, "broke2bankable-working-model.pdf");
    if (!isInsideDir(pdfPath, __dirname) || !fs.existsSync(pdfPath)) {
      res.status(404).json({ error: "Working Model PDF not found." });
      return;
    }
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.download(pdfPath, "broke2bankable-working-model.pdf");
  });

  // 1) Co-Founder Chat (JEV_PLUS_GEMMA4 live writer grounded in Jev JSON + RAG citations)
  app.post("/api/cofounder/chat", async (req, res) => {
    const startedAt = Date.now();
    try {
      const { message, lang, profile, jevJson, ragChunks, history, isProactive } =
        req.body as {
          message?: string;
          lang?: string;
          profile?: Record<string, unknown>;
          jevJson?: Record<string, unknown>;
          ragChunks?: Array<{ id: string; title: string; summary: string }>;
          history?: Array<{ role: string; text: string }>;
          isProactive?: boolean;
        };

      if (!checkRateLimit(aiRateLog, `chat:${getClientKey(req)}`, 20, 60_000)) {
        res.status(429).json({
          error: "Too many AI chat requests. Please wait a moment and try again.",
        });
        return;
      }

      const cleanMessage = cleanText(message, 2000);
      if (!cleanMessage || !profile || typeof profile !== "object" || Array.isArray(profile)) {
        res.status(400).json({ error: "Missing message or founder profile." });
        return;
      }

      const serializedProfile = JSON.stringify(profile);
      if (serializedProfile.length > 20_000) {
        res.status(400).json({ error: "Founder profile payload is too large." });
        return;
      }

      const ai = getAiClient();
      if (!ai) {
        res.status(400).json({
          error:
            "GEMINI_API_KEY is not configured. Add it in Settings > Secrets to enable live Gemma 4 / Gemini responses.",
        });
        return;
      }

      const safeLang = typeof lang === "string" && ALLOWED_LANGS.has(lang) ? lang : "en";
      const targetLang = getLanguageName(safeLang);
      const ragText = (Array.isArray(ragChunks) ? ragChunks : [])
        .slice(0, 5)
        .map((c) => {
          const id = cleanText(c?.id, 32);
          const title = cleanText(c?.title, 100);
          const summary = cleanText(c?.summary, 300);
          return id && title ? `${id} ${title}: ${summary}` : "";
        })
        .filter(Boolean)
        .join("\n");

      const systemInstruction = `You are "Broke2Bankable AI Co-Founder", a street-smart, encouraging startup mentor for resource-strapped Indian Tier-2/3 students and first-time founders.
Respond in ${targetLang}.

Rules:
- Ground every claim in the founder's EXACT numbers from the profile and Jev JSON.
- Cite relevant [RAG:*] IDs inline (exactly as given in the Retrieved RAG Chunks) whenever referencing GST, Udyam, Mudra, PMEGP, NIDHI-PRAYAS, SISFS, FSSAI, ONDC, or PMF rules.
- NEVER tell a founder unconditionally that GST registration is unnecessary. Thresholds (₹10L/₹20L/₹40L) are conditional on state, PAN-wide aggregate turnover, supply type (exclusive goods vs services/mixed), excluded goods (ice cream, pan masala, tobacco, bricks/tiles), inter-state supply, e-commerce enrolment (Notif. 34/2023-CT, 31 Jul 2023), and Section 24 compulsory triggers. Always advise confirming on gst.gov.in or with a CA.
- NEVER force or assume a positive margin when jevJson.marginPerUnit <= 0 or jevJson.isLossMaking is true. Explicitly flag the business as loss-making (or zero-margin), state the exact negative margin per unit, and advise fixing pricing or unit cost BEFORE scaling or spending on marketing.
- Keep responses sharp, warm, and action-oriented (3–5 sentences or 3 crisp numbered steps max).
- No fluff, no markdown headers (#), minimal bold (**text**) for key ₹ figures only.
- ${Boolean(isProactive) ? "You are reaching out FIRST (proactively) right after checking their venture snapshot — open with one specific observation and one immediate action step." : "Answer the founder's question directly and end with one micro-action they can finish today."}`;

      const recentHistory = (Array.isArray(history) ? history : [])
        .slice(-6)
        .map((h) => {
          const roleLabel = h?.role === "assistant" ? "Co-Founder" : "Founder";
          const safeText = cleanText(h?.text, 800);
          return safeText ? `${roleLabel}: ${safeText}` : "";
        })
        .filter(Boolean)
        .join("\n");

      const safeJev =
        jevJson && typeof jevJson === "object" && !Array.isArray(jevJson)
          ? JSON.stringify(jevJson).slice(0, 2000)
          : "{}";

      const prompt = [
        `Founder Profile JSON: ${serializedProfile}`,
        `Structured Jev Math Output: ${safeJev}`,
        ragText ? `Retrieved RAG Chunks:\n${ragText}` : "",
        recentHistory ? `Recent Conversation:\n${recentHistory}` : "",
        `Current Prompt: ${cleanMessage}`,
      ]
        .filter(Boolean)
        .join("\n\n");

      const { text: reply, modelUsed, attempts } = await runInteractionWithFallback({
        ai,
        system_instruction: systemInstruction,
        input: prompt,
      });

      const latencyMs = Date.now() - startedAt;
      const estTokens = Math.max(
        90,
        Math.round((prompt.length + reply.length) / 4)
      );

      res.json({
        reply,
        model: modelUsed,
        attempts,
        latencyMs,
        estTokens,
        rupeesSaved: 18, // compared to paid consultant / uncapped research query
      });
    } catch (err) {
      const apiErr = extractApiError(err);
      res.status(apiErr.status).json({ error: apiErr.message });
    }
  });

  // 2) Interactive Onboarding Blueprint Generator (CapEx swaps, unit economics, beta copy)
  app.post("/api/onboarding/generate", async (req, res) => {
    try {
      const {
        ideaText,
        category,
        city,
        stateName,
        capital,
        dailyHours,
        lang,
        problemSolved,
        targetCustomer,
        salesChannels,
        monthlyProfitGoal,
        plannedPrice,
        existingAssets,
        currentStage,
        biggestBottleneck,
        supplyType,
      } = req.body as {
        ideaText?: string;
        category?: string;
        city?: string;
        stateName?: string;
        capital?: number;
        dailyHours?: number;
        lang?: string;
        problemSolved?: string;
        targetCustomer?: string;
        salesChannels?: string[];
        monthlyProfitGoal?: number;
        plannedPrice?: number;
        existingAssets?: string[];
        currentStage?: string;
        biggestBottleneck?: string;
        supplyType?: string;
      };

      if (!checkRateLimit(aiRateLog, `onboarding:${getClientKey(req)}`, 10, 60_000)) {
        res.status(429).json({
          error: "Too many blueprint requests. Please wait a moment and try again.",
        });
        return;
      }

      const safeIdea = cleanText(ideaText, 200);
      const safeCapital = Number(capital);
      if (!safeIdea || !Number.isFinite(safeCapital) || safeCapital < 500 || safeCapital > 10_000_000) {
        res.status(400).json({ error: "Provide a valid idea description and capital (₹500–₹1Cr)." });
        return;
      }

      const safeCategory =
        typeof category === "string" && ALLOWED_CATEGORIES.has(category)
          ? category
          : "food";
      const safeSupply =
        typeof supplyType === "string" && ALLOWED_SUPPLY_TYPES.has(supplyType)
          ? supplyType
          : "goods";
      const safeLang = typeof lang === "string" && ALLOWED_LANGS.has(lang) ? lang : "en";
      const safeCity = cleanText(city, 80) || "Jaipur";
      const safeState = cleanText(stateName, 80) || "Rajasthan";
      const safeHoursRaw = Number(dailyHours);
      const safeHours =
        Number.isFinite(safeHoursRaw) && safeHoursRaw >= 0.5 && safeHoursRaw <= 16
          ? safeHoursRaw
          : 2;
      const safeProfitGoalRaw = Number(monthlyProfitGoal);
      const safeProfitGoal =
        Number.isFinite(safeProfitGoalRaw) &&
        safeProfitGoalRaw >= 1000 &&
        safeProfitGoalRaw <= 10_000_000
          ? Math.round(safeProfitGoalRaw)
          : 10000;
      const safePlannedPriceRaw = Number(plannedPrice);
      const safePlannedPrice =
        plannedPrice !== undefined &&
        Number.isFinite(safePlannedPriceRaw) &&
        safePlannedPriceRaw >= 10 &&
        safePlannedPriceRaw <= 1_000_000
          ? Math.round(safePlannedPriceRaw)
          : null;
      const safeChannels = cleanStringArray(salesChannels, 8, 60);
      const safeAssets = cleanStringArray(existingAssets, 8, 60);
      const safeStage =
        typeof currentStage === "string" && ALLOWED_STAGES.has(currentStage)
          ? currentStage
          : "";
      const safeBuyer = cleanText(targetCustomer, 120);
      const safeProblem = cleanText(problemSolved, 200);
      const safeBottleneck = cleanText(biggestBottleneck, 120);

      const ai = getAiClient();
      if (!ai) {
        res.status(400).json({
          error:
            "GEMINI_API_KEY not configured. Falling back to offline category template.",
        });
        return;
      }

      const contextLines = [
        `Venture Idea: "${safeIdea}" (${safeCategory}, supply type: ${safeSupply})`,
        `Location: ${safeCity}, ${safeState}`,
        `Starting Capital: ₹${Math.round(safeCapital)} | Daily Hours: ${safeHours} hrs/day | Monthly Profit Goal: ₹${safeProfitGoal}`,
        safeBuyer ? `Target Customer: ${safeBuyer}` : "",
        safeProblem ? `Problem Solved: ${safeProblem}` : "",
        safeChannels.length > 0 ? `Sales Channels: ${safeChannels.join(", ")}` : "",
        safePlannedPrice !== null
          ? `Founder's Planned Selling Price: ₹${safePlannedPrice}`
          : "",
        safeAssets.length > 0
          ? `Assets Already Owned (set leanCost to 0 if covered): ${safeAssets.join(", ")}`
          : "",
        safeStage ? `Current Stage: ${safeStage}` : "",
        safeBottleneck ? `Biggest Bottleneck: ${safeBottleneck}` : "",
      ]
        .filter(Boolean)
        .join("\n");

      const systemInstruction = `You are a lean Indian startup architect helping a student/first-time founder build a realistic Tier-2/3 launch blueprint.
Write copy in ${getLanguageName(safeLang)}.
Keep all costs realistic for Tier-2/3 India in ₹ INR. Ensure the sum of leanCost across capExSwaps fits comfortably inside ₹${Math.round(safeCapital)}, and set leanCost to 0 whenever the founder already owns an asset covering that swap. Never artificially inflate sellingPrice or deflate variableCost to hide a loss-making plan: if the founder's planned selling price is below realistic variable cost, preserve the realistic variable cost so the negative margin is exposed. Tailor betaHeadline and starterWhatsApp directly to the target customer and problem solved.`;

      const { text: raw, modelUsed } = await runInteractionWithFallback({
        ai,
        system_instruction: systemInstruction,
        input: `Generate a tailored lean launch blueprint from these founder inputs:\n${contextLines}`,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              ideaTitle: { type: "string" },
              betaHeadline: { type: "string" },
              starterWhatsApp: { type: "string" },
              sellingPrice: { type: "number" },
              variableCost: { type: "number" },
              fixedDailyCost: { type: "number" },
              capExSwaps: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    item: { type: "string" },
                    traditionalCost: { type: "number" },
                    leanOption: { type: "string" },
                    leanCost: { type: "number" },
                    note: { type: "string" },
                  },
                  required: [
                    "item",
                    "traditionalCost",
                    "leanOption",
                    "leanCost",
                    "note",
                  ],
                },
              },
            },
            required: [
              "ideaTitle",
              "betaHeadline",
              "starterWhatsApp",
              "sellingPrice",
              "variableCost",
              "fixedDailyCost",
              "capExSwaps",
            ],
          },
        },
      });

      const parsed = extractJsonObject<{
        ideaTitle?: unknown;
        betaHeadline?: unknown;
        starterWhatsApp?: unknown;
        sellingPrice?: unknown;
        variableCost?: unknown;
        fixedDailyCost?: unknown;
        capExSwaps?: unknown;
      }>(raw);

      const sp = Number(parsed.sellingPrice);
      const vc = Number(parsed.variableCost);
      const fdc = Number(parsed.fixedDailyCost);
      if (
        typeof parsed.ideaTitle !== "string" ||
        !parsed.ideaTitle.trim() ||
        !Number.isFinite(sp) ||
        !Number.isFinite(vc) ||
        !Number.isFinite(fdc) ||
        !Array.isArray(parsed.capExSwaps) ||
        parsed.capExSwaps.length === 0
      ) {
        res.status(502).json({
          error: "AI returned an incomplete blueprint. Please retry.",
        });
        return;
      }

      res.json({
        ideaTitle: parsed.ideaTitle.trim(),
        betaHeadline:
          typeof parsed.betaHeadline === "string" ? parsed.betaHeadline.trim() : "",
        starterWhatsApp:
          typeof parsed.starterWhatsApp === "string"
            ? parsed.starterWhatsApp.trim()
            : "",
        sellingPrice: Math.round(sp),
        variableCost: Math.round(vc),
        fixedDailyCost: Math.max(0, Math.round(fdc)),
        capExSwaps: parsed.capExSwaps,
        model: modelUsed,
      });
    } catch (err) {
      const apiErr = extractApiError(err);
      res.status(apiErr.status).json({ error: apiErr.message });
    }
  });

  // 3) x402 Micro-Spend Evidence Oracle Purchase (rate-limited + persistent JSON receipts)
  app.post("/api/x402/buy", (req, res) => {
    try {
      const {
        sourceId,
        sourceTitle,
        provider,
        priceRupees,
        likelihoodRatio,
        dataPreview,
        currentPrior,
        spentSoFar,
        capRupees,
        city,
        mode: rawMode,
      } = req.body as {
        sourceId?: string;
        sourceTitle?: string;
        provider?: string;
        priceRupees?: number;
        likelihoodRatio?: number;
        dataPreview?: string;
        currentPrior?: number;
        spentSoFar?: number;
        capRupees?: number;
        city?: string;
        mode?: string;
      };

      const mode = resolveMode(rawMode);

      const cleanSourceId = cleanText(sourceId, 64);
      const cleanSourceTitle = cleanText(sourceTitle, 140);
      const cleanProvider = cleanText(provider, 80) || "Local Market Node";
      const cleanPreview = cleanText(dataPreview, 320);
      const cleanCity = cleanText(city, 80) || "Tier-2/3 India";

      if (
        !SOURCE_ID_RE.test(cleanSourceId) ||
        !cleanSourceTitle ||
        typeof priceRupees !== "number" ||
        !Number.isFinite(priceRupees) ||
        priceRupees <= 0 ||
        priceRupees > 500
      ) {
        res.status(400).json({ error: "Invalid x402 purchase payload." });
        return;
      }

      const cleanPrice = Math.round(priceRupees * 100) / 100;
      const cap =
        typeof capRupees === "number" && Number.isFinite(capRupees) && capRupees > 0
          ? capRupees
          : 50;
      const clientSpent =
        typeof spentSoFar === "number" && Number.isFinite(spentSoFar) && spentSoFar >= 0
          ? spentSoFar
          : 0;

      const existing = readReceipts(mode);
      if (existing.some((r) => r.sourceId === cleanSourceId)) {
        res.status(409).json({
          error: "This evidence signal has already been purchased in the current mode.",
        });
        return;
      }

      const ledgerSpent = existing.reduce((sum, r) => sum + r.priceRupees, 0);
      const effectiveSpent = Math.max(clientSpent, ledgerSpent);

      // Enforce per-cap spending protection
      if (effectiveSpent + cleanPrice > cap) {
        res.status(402).json({
          error: `x402 spend cap reached (₹${effectiveSpent} + ₹${cleanPrice} > ₹${cap} cap). Raise cap or audit existing receipts.`,
        });
        return;
      }

      if (!checkRateLimit(x402RateLog, `${mode}-${getClientKey(req)}`, 12, 60_000)) {
        res.status(429).json({
          error: "x402 rate limit hit (12 requests/min). Wait a few seconds before buying again.",
        });
        return;
      }

      // Bayesian update: P(H|E) = (P(H)*LR) / (P(H)*LR + (1-P(H)))
      const rawPrior = Number(currentPrior ?? 0.28);
      const clampedPrior = Number.isFinite(rawPrior)
        ? Math.min(0.95, Math.max(0.05, rawPrior))
        : 0.28;
      // Round prior BEFORE signing so stored receipt and verification hash always match
      const priorProb = Number(clampedPrior.toFixed(4));

      const rawLr = Number(likelihoodRatio ?? 1.65);
      const lr = Number.isFinite(rawLr)
        ? Math.max(1.05, Math.min(4.0, rawLr))
        : 1.65;
      const signal: "FAVORABLE" | "CAUTIOUS" = lr >= 1.25 ? "FAVORABLE" : "CAUTIOUS";
      const posteriorRaw = (priorProb * lr) / (priorProb * lr + (1 - priorProb));
      const posteriorProb = Number(Math.min(0.96, posteriorRaw).toFixed(4));

      const purchasedAt = new Date().toISOString();
      const receiptId = `x402_${crypto
        .createHash("sha256")
        .update(`${mode}:${cleanSourceId}:${purchasedAt}:${cleanPrice}`)
        .digest("hex")
        .slice(0, 12)
        .toUpperCase()}`;

      const payloadText = `${cleanPreview || "Verified local market benchmark"} [${cleanCity} · Checked ${new Date().toLocaleDateString("en-IN")}]`;

      const signatureHash = crypto
        .createHash("sha256")
        .update(
          `${receiptId}|${cleanSourceId}|${cleanPrice}|${priorProb}|${posteriorProb}|${purchasedAt}`
        )
        .digest("hex")
        .slice(0, 24);

      const receipt: StoredReceipt = {
        receiptId,
        sourceId: cleanSourceId,
        sourceTitle: cleanSourceTitle,
        provider: cleanProvider,
        priceRupees: cleanPrice,
        priorProb,
        posteriorProb,
        signal,
        dataPayload: payloadText,
        purchasedAt,
        signatureHash,
      };

      writeReceipts([receipt, ...existing].slice(0, 200), mode);

      res.json({ receipt });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : "Failed to settle x402 receipt.",
      });
    }
  });

  app.get("/api/x402/receipts", (req, res) => {
    const mode = resolveMode(req.query.mode);
    res.json({ receipts: readReceipts(mode), mode });
  });

  app.delete("/api/x402/receipts", (req, res) => {
    try {
      const mode = resolveMode(req.query.mode);
      writeReceipts([], mode);
      res.json({ ok: true, mode, receipts: [] });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : "Failed to clear receipts.",
      });
    }
  });

  // 4) Receipt Verification Endpoint
  app.get("/api/x402/verify/:receipt", (req, res) => {
    const mode = resolveMode(req.query.mode);
    const id = cleanText(req.params.receipt, 32).toUpperCase();
    if (!RECEIPT_ID_RE.test(id)) {
      res.status(400).json({
        valid: false,
        receiptId: id,
        mode,
        verifiedAt: new Date().toISOString(),
        message: "Invalid receipt ID format (expected x402_ followed by 12 hex characters).",
      });
      return;
    }

    const receipts = readReceipts(mode);
    const found = receipts.find((r) => r.receiptId.toUpperCase() === id);
    if (!found) {
      res.json({
        valid: false,
        receiptId: id,
        mode,
        verifiedAt: new Date().toISOString(),
        message: `Receipt ID not found in ${mode === "demo" ? "demo" : "real-user"} x402 audit ledger.`,
      });
      return;
    }

    const expectedSig = crypto
      .createHash("sha256")
      .update(
        `${found.receiptId}|${found.sourceId}|${found.priceRupees}|${found.priorProb}|${found.posteriorProb}|${found.purchasedAt}`
      )
      .digest("hex")
      .slice(0, 24);

    const ledgerName =
      mode === "demo" ? "x402_receipts_demo.json" : "x402_receipts.json";
    const valid = safeEqualHex(expectedSig, found.signatureHash);

    res.json({
      valid,
      receipt: found,
      mode,
      verifiedAt: new Date().toISOString(),
      message: valid
        ? `Signature verified against ${ledgerName} audit log.`
        : "Signature mismatch — receipt record may have been altered.",
    });
  });

  // 5) Grant Application Q&A Simulator (Banker / Judge Cross-Questioning)
  app.post("/api/grants/simulate", async (req, res) => {
    try {
      if (!checkRateLimit(aiRateLog, `grants:${getClientKey(req)}`, 15, 60_000)) {
        res.status(429).json({
          error: "Too many simulator requests. Please wait a moment and try again.",
        });
        return;
      }

      const { schemeId, schemeName, lang, profile, stats, citations } = req.body as {
        schemeId?: string;
        schemeName?: string;
        lang?: string;
        profile?: Record<string, unknown>;
        stats?: Record<string, unknown>;
        citations?: string[];
      };

      const ai = getAiClient();
      if (!ai) {
        res.status(400).json({
          error: "GEMINI_API_KEY is not configured. Check Settings > Secrets.",
        });
        return;
      }

      const safeSchemeId =
        typeof schemeId === "string" && ALLOWED_SCHEMES.has(schemeId) ? schemeId : "";
      if (!safeSchemeId || !profile || typeof profile !== "object" || Array.isArray(profile)) {
        res.status(400).json({ error: "Missing or invalid grant scheme or founder profile." });
        return;
      }

      const serializedProfile = JSON.stringify(profile);
      if (serializedProfile.length > 10_000) {
        res.status(400).json({ error: "Profile payload is too large." });
        return;
      }

      const safeSchemeName = cleanText(schemeName, 80) || safeSchemeId;
      const safeLang = typeof lang === "string" && ALLOWED_LANGS.has(lang) ? lang : "en";
      const safeCitations = cleanStringArray(citations, 8, 40);
      const safeStats =
        stats && typeof stats === "object" && !Array.isArray(stats)
          ? JSON.stringify(stats).slice(0, 1000)
          : "{}";

      const systemInstruction = `You are a sharp, fair Indian bank loan officer / startup grant jury member interviewing a Tier-2/3 founder applying for ${safeSchemeName}.
Write in ${getLanguageName(safeLang)}.
Ground the question and winning model answer strictly in the founder's actual numbers, unit economics, paid beta orders, and x402 evidence count. Reference relevant [RAG:*] IDs. If the business has zero or negative unit margin (loss-making), make the question challenge that loss explicitly and have the model answer lay out a concrete pricing/cost fix before asking for funding.`;

      const { text: raw, modelUsed } = await runInteractionWithFallback({
        ai,
        system_instruction: systemInstruction,
        input: `Founder venture: ${serializedProfile}\nLive readiness stats: ${safeStats}\nAvailable citations: ${safeCitations.join(", ")}\n\nGenerate ONE tough, realistic judge/banker question and a winning grounded answer.`,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              question: { type: "string" },
              focusArea: { type: "string" },
              modelAnswer: { type: "string" },
              citations: {
                type: "array",
                items: { type: "string" },
              },
              followUpTip: { type: "string" },
            },
            required: [
              "question",
              "focusArea",
              "modelAnswer",
              "citations",
              "followUpTip",
            ],
          },
        },
      });

      const parsed = extractJsonObject<{
        question?: unknown;
        focusArea?: unknown;
        modelAnswer?: unknown;
        citations?: unknown;
        followUpTip?: unknown;
      }>(raw);

      if (
        typeof parsed.question !== "string" ||
        !parsed.question.trim() ||
        typeof parsed.modelAnswer !== "string" ||
        !parsed.modelAnswer.trim()
      ) {
        res.status(502).json({
          error: "AI returned an incomplete grant Q&A response. Please retry.",
        });
        return;
      }

      res.json({
        schemeId,
        question: parsed.question.trim(),
        focusArea:
          typeof parsed.focusArea === "string" && parsed.focusArea.trim()
            ? parsed.focusArea.trim()
            : "Unit Economics & Readiness",
        modelAnswer: parsed.modelAnswer.trim(),
        citations: Array.isArray(parsed.citations)
          ? parsed.citations.filter((c): c is string => typeof c === "string" && Boolean(c.trim()))
          : [],
        followUpTip:
          typeof parsed.followUpTip === "string"
            ? parsed.followUpTip.trim()
            : "Keep verified UPI receipts ready.",
        model: modelUsed,
      });
    } catch (err) {
      const apiErr = extractApiError(err);
      res.status(apiErr.status).json({ error: apiErr.message });
    }
  });

  // 6) Market Intelligence / Market Analysis (Gemini + Google Search Grounding)
  app.post("/api/market/analyze", async (req, res) => {
    try {
      if (!checkRateLimit(aiRateLog, `market:${getClientKey(req)}`, 8, 60_000)) {
        res.status(429).json({
          error:
            "Too many market analysis requests. Please wait a minute and try again.",
        });
        return;
      }

      const ai = getAiClient();
      if (!ai) {
        res.status(400).json({
          error:
            "Live market research requires GEMINI_API_KEY. Add it in Settings > Secrets to enable Google Search-grounded market analysis.",
        });
        return;
      }

      if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
        res.status(400).json({ error: "Invalid market analysis request body." });
        return;
      }

      const report = await runMarketAnalysis(ai, req.body);
      res.json({ report });
    } catch (err) {
      const httpStatus =
        typeof err === "object" && err !== null && "httpStatus" in err
          ? Number((err as { httpStatus?: unknown }).httpStatus)
          : NaN;
      if (Number.isFinite(httpStatus) && httpStatus >= 400 && httpStatus < 600) {
        res.status(httpStatus).json({
          error: err instanceof Error ? err.message : "Market analysis request failed.",
        });
        return;
      }
      const apiErr = extractApiError(err);
      res.status(apiErr.status).json({ error: apiErr.message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Broke2Bankable server running on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
