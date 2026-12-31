export type SlideLayout =
  | "cover"
  | "stats-grid"
  | "two-col"
  | "module-map"
  | "table"
  | "timeline"
  | "architecture"
  | "roadmap";

export interface SlideStat {
  value: string;
  label: string;
  sub?: string;
}

export interface SlideCard {
  badge?: string;
  title: string;
  subtitle?: string;
  bullets: string[];
  accent?: "emerald" | "gold" | "teal";
}

export interface SlideTableRow {
  cells: string[];
}

export interface PitchSlide {
  number: number;
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  layout: SlideLayout;
  stats?: SlideStat[];
  cards?: SlideCard[];
  columns?: Array<{
    heading: string;
    badge?: string;
    items: string[];
    accent?: "emerald" | "gold";
  }>;
  table?: {
    headers: string[];
    rows: SlideTableRow[];
  };
  timeline?: Array<{
    step: string;
    time: string;
    title: string;
    detail: string;
  }>;
  footerNote?: string;
  speakerNotes: string;
}

export const PITCH_DECK_META = {
  title: "Broke2Bankable — Hackathon Pitch Deck",
  subtitle: "Offline-first Multilingual AI Co-Founder for India's Tier-2/3 Founders",
  presenter: "Broke2Bankable Team",
  totalSlides: 12,
  fileName: "Broke2Bankable-Hackathon-Pitch-Deck.pptx",
};

export const PITCH_SLIDES: PitchSlide[] = [
  {
    number: 1,
    id: "cover",
    tag: "HACKATHON PITCH DECK · 2026",
    title: "Broke2Bankable",
    subtitle:
      "An offline-first, multilingual AI Co-Founder that turns ₹500–₹50,000 ideas into evidence-backed, grant-ready businesses.",
    layout: "cover",
    stats: [
      { value: "6", label: "Core Modules", sub: "End-to-end launch OS" },
      { value: "4", label: "Indian Languages", sub: "EN · हिन्दी · தமிழ் · বাংলা" },
      { value: "₹500–50K", label: "Capital Focus", sub: "Lean CapEx swaps" },
      { value: "Live", label: "Web Grounding", sub: "Google Search sources" },
    ],
    footerNote: "Built for Tier-2/3 students, campus innovators & first-time MSME founders",
    speakerNotes:
      "Namaste judges! Most startup tools assume venture funding and fluent English. Broke2Bankable is built specifically for a college student or first-time founder in Jaipur, Indore, Patna, or Coimbatore starting with ₹500 to ₹50,000. In the next 11 slides we'll cover the problem, solution, exact breakdown of every single page inside our app, architecture, security, live demo flow, and roadmap.",
  },
  {
    number: 2,
    id: "problem",
    tag: "01 · THE PROBLEM",
    title: "Why 90% of Low-Budget Ideas Stall Before Day 30",
    subtitle:
      "First-time Indian founders don't fail from lack of hustle — they fail from guesswork, high setup costs, and scattered compliance info.",
    layout: "two-col",
    columns: [
      {
        badge: "FOUNDER REALITY",
        heading: "What Breaks Early Ventures",
        accent: "gold",
        items: [
          "Expensive Research: Market reports cost ₹15K–₹1L+, locking out students with ₹2,000 budgets.",
          "Blind CapEx Spending: Buying new gear before getting even 10 paid local customers.",
          "Language Barrier: Most tools are English-only; regional founders struggle with finance jargon.",
          "Confusion on Rules: Myths around '₹40L GST free limit' and missed Section 24 compulsory cases.",
          "Grant Overwhelm: MUDRA, PMEGP, NIDHI-PRAYAS, SISFS portals feel impossible to navigate.",
        ],
      },
      {
        badge: "GAP IN EXISTING TOOLS",
        heading: "Why Generic AI Chatbots Fail",
        accent: "emerald",
        items: [
          "Hallucinated Market Sizes: Confuse YoY growth with CAGR or invent fake competitor pricing.",
          "No Local Proof: Give Silicon Valley advice instead of hostel/mandi/UPI validation steps.",
          "Zero Audit Trail: No signed proof of demand checks to show bankers or incubators.",
          "One-Shot Replies: Don't track testers, repeat buyers, Udyam status, or daily sprints.",
          "Demo vs Real Mix-Up: Sample numbers leak into real founder business math.",
        ],
      },
    ],
    footerNote: "Our goal: Replace guesswork with verified math, regional-language clarity, and actionable next steps.",
    speakerNotes:
      "Highlight the contrast between generic chatbots and real founder needs. First-time founders lose money in three exact places: wrong CapEx purchases, bad pricing/GST assumptions, and zero verified demand evidence when applying for grants or bank loans.",
  },
  {
    number: 3,
    id: "solution",
    tag: "02 · THE SOLUTION",
    title: "One Co-Founder OS From Idea to Bankable Proof",
    subtitle:
      "Broke2Bankable guides founders through a closed loop: Plan Lean → Check Market → Prove Demand → Rank Grants → Execute Daily.",
    layout: "stats-grid",
    stats: [
      { value: "5-Step", label: "Setup Wizard", sub: "Voice/text + CapEx swaps" },
      { value: "10-Sec", label: "Live Market Report", sub: "TAM/SAM/SOM + YoY/CAGR" },
      { value: "HMAC", label: "x402 Receipts", sub: "Tamper-proof micro-checks" },
      { value: "#1→#4", label: "Ranked Grants", sub: "Auto-selected apply steps" },
    ],
    cards: [
      {
        badge: "MULTILINGUAL + VOICE",
        title: "Speaks Your Language",
        bullets: [
          "Auto-detects English, Hindi, Tamil & Bengali in chat and onboarding.",
          "Voice input via browser speech recognition (en-IN, hi-IN, ta-IN, bn-IN).",
          "Deterministic profit, payback & unit math grounded in user's own numbers.",
        ],
        accent: "emerald",
      },
      {
        badge: "TRUSTED SEPARATION",
        title: "Real-User vs Demo Mode",
        bullets: [
          "Real-User Mode starts 100% clean — zero fake sales or pre-filled testers.",
          "Demo Mode lets judges explore instantly with isolated storage & ledgers.",
          "Clear top banner prevents sample data from ever mixing with real metrics.",
        ],
        accent: "gold",
      },
      {
        badge: "LEAN CAPITAL FIRST",
        title: "Built for ₹500–₹50,000",
        bullets: [
          "CapEx Swap Planner cuts upfront machine/shop costs into low-risk rentals.",
          "Action plans prioritize zero/low-budget demand tests before spending cash.",
          "Exports printable A4 QR posters, PDF market reports, and JSON certificates.",
        ],
        accent: "teal",
      },
    ],
    speakerNotes:
      "Here is our solution in one frame. Notice the closed loop and the strict separation between Demo Mode and Real-User Mode. That honesty — plus regional language support and real verifiable math — makes Broke2Bankable genuinely usable on day one.",
  },
  {
    number: 4,
    id: "module-map",
    tag: "03 · COMPLETE APP MAP (PAGE MEI KYA KYA HAI)",
    title: "All 6 Modules + Global Utilities at a Glance",
    subtitle:
      "Every tab inside the Broke2Bankable navigation bar maps directly to one stage of turning a rough idea into a fundable business.",
    layout: "module-map",
    cards: [
      {
        badge: "TAB 1",
        title: "Co-Founder (Home)",
        subtitle: "OverviewCoFounder.tsx",
        bullets: [
          "Founder profile, location, capital & stage snapshot",
          "Unit economics, payback & CapEx swap summary",
          "Mitra chat + quick chips + Calculation Trace toggle",
        ],
        accent: "emerald",
      },
      {
        badge: "TAB 2",
        title: "x402 Oracle",
        subtitle: "X402OracleView.tsx",
        bullets: [
          "Hard ₹ budget cap for micro market checks",
          "Bayesian prior → posterior confidence boost",
          "HMAC-signed receipts + live tamper verifier",
        ],
        accent: "teal",
      },
      {
        badge: "TAB 3",
        title: "Beta & PMF Lab",
        subtitle: "BetaPmfView.tsx",
        bullets: [
          "Printable A4 QR poster + scan counter",
          "Interactive price/margin & segment simulator",
          "Tester CRM pipeline (Lead→Paid→Repeat) + CSV",
        ],
        accent: "emerald",
      },
      {
        badge: "TAB 4",
        title: "Grants & Funding",
        subtitle: "GrantsRagView.tsx",
        bullets: [
          "Auto-ranked #1→#4 best-fit Indian schemes",
          "Checkable Apply Steps + docs + official portals",
          "Collapsible Q&A Sim, GST Checker & RAG Vault",
        ],
        accent: "gold",
      },
      {
        badge: "TAB 5",
        title: "Daily Sprint",
        subtitle: "DailySprintView.tsx",
        bullets: [
          "Actionable daily execution checklist & streak",
          "Custom task creator with time estimates",
          "Regenerate sprint tailored to business stage",
        ],
        accent: "teal",
      },
      {
        badge: "TAB 6",
        title: "Market Intelligence",
        subtitle: "MarketIntelligenceView.tsx",
        bullets: [
          "Live Google Search grounded 10-section report",
          "TAM/SAM/SOM, YoY vs CAGR charts & competitors",
          "7-factor Opportunity Score + PDF & history",
        ],
        accent: "emerald",
      },
    ],
    footerNote: "Plus Global Layer: 5-Step Onboarding Wizard · Floating Mitra AI Bot · Mode Banner · Working Model PDF & Source ZIP",
    speakerNotes:
      "Judges often ask 'exactly what is inside each page?' — this slide is your map! Slides 5, 6, 7, and 8 walk through every single feature inside every tab plus the global utilities.",
  },
  {
    number: 5,
    id: "pages-1-2",
    tag: "04 · PAGE BREAKDOWN · TABS 1 & 2",
    title: "Inside Co-Founder & x402 Oracle Pages",
    subtitle:
      "Daily AI decision support paired with cryptographically verifiable, budget-capped demand validation.",
    layout: "two-col",
    columns: [
      {
        badge: "PAGE 1 · CO-FOUNDER HOME",
        heading: "OverviewCoFounder & Mitra Chat",
        accent: "emerald",
        items: [
          "Hero Workspace Banner: Shows business name, city, capital, stage + 'Proactive check-in' or 'Set up your business' CTA.",
          "Live Progress Metrics: Streak days, x402 receipts count, paid orders, repeat buyers, total ₹ revenue & sprint progress.",
          "Multilingual Chat Console: Auto-detects EN / हिन्दी / தமிழ் / বাংলা with voice input mic button.",
          "One-Tap Quick Chips: GST threshold check, daily target for ₹10,000/mo profit, affordable units, payback days, first 10 orders.",
          "Grounded Calculation Trace: Expandable drawer revealing exact deterministic math & [RAG:*] policy citations used.",
          "Smart Empty-State Guidance: Prompts real founders to enter real data or try isolated Demo Mode.",
        ],
      },
      {
        badge: "PAGE 2 · X402 ORACLE",
        heading: "Micro-Data Paywall & Evidence Ledger",
        accent: "gold",
        items: [
          "Comparison Matrix: Blind Guess (₹0, high risk) vs Uncapped Subscriptions vs Broke2Bankable x402 (capped micro-spend).",
          "Editable Spend Cap: Founder sets hard ₹ cap (blocks buys once exceeded to protect capital).",
          "Local Signal Catalog: Small-ticket evidence packs updating Bayesian prior → posterior probability with exact +% confidence gain.",
          "HMAC-SHA256 Signed Receipts: Every purchase logs a unique X402_XXXXXXXXXXXX receipt ID & signature hash on the server.",
          "Live Receipt Verifier: Paste any receipt ID to verify authenticity via timing-safe GET /api/x402/verify/:receipt.",
          "Export Audit Certificate (JSON): Downloadable evidence file ready for mentors, judges, or bank officers.",
        ],
      },
    ],
    speakerNotes:
      "Tab 1 is the command center where Mitra gives grounded unit-economics advice in the founder's own language. Tab 2 (x402 Oracle) solves the trust problem — instead of spending ₹20,000 on subscriptions, founders spend tiny capped amounts and walk away with cryptographically verifiable proof.",
  },
  {
    number: 6,
    id: "pages-3-4",
    tag: "05 · PAGE BREAKDOWN · TABS 3 & 4",
    title: "Inside Beta & PMF Lab + Grants Pages",
    subtitle:
      "Turning real hostel/local demand into trackable orders — and automatically ranking the simplest Indian funding route.",
    layout: "two-col",
    columns: [
      {
        badge: "PAGE 3 · BETA & PMF LAB",
        heading: "BetaPmfView (Campus & Local Traction)",
        accent: "emerald",
        items: [
          "Printable A4 QR Drop Poster: Auto-generated SVG QR code + WhatsApp drop copy tailored to founder's offer & city.",
          "Margin Loss Alert: Instant warning banner if Selling Price ≤ Variable Cost before launching ads or posters.",
          "Interactive Simulator: Test Hostels / Gym Crew / Offices segments and see live margin, payback & break-even output.",
          "Customer / Tester CRM: Add real leads with name, phone/tag & segment; cycle status (Interest → Paid → Repeat) & delete.",
          "Live Traction Counters: Tracks QR scans, paid orders, repeat buyers, and verified ₹ revenue automatically.",
          "Export CSV: One-click download of customer traction log for grant forms or incubator reviews.",
        ],
      },
      {
        badge: "PAGE 4 · GRANTS (RANKED & SIMPLE)",
        heading: "GrantsRagView (Best-Fit Sequence)",
        accent: "gold",
        items: [
          "Auto-Ranked #1 → #4 Sequence: Ranks MUDRA Shishu, PMEGP, NIDHI-PRAYAS & SISFS (55% readiness + 45% profile fit).",
          "Auto-Selected #1 Best Match: Spotlight card shows why it fits best, funding type, approval timeline & readiness bar.",
          "Checkable Apply Steps: 5 step-by-step actions persisted in localStorage + required documents checklist + official portal link.",
          "Udyam Toggle: One-click free Udyam MSME status tracking that immediately recalculates scheme readiness.",
          "Collapsible Extra Tools: Banker/Judge Mock Q&A Simulator (AI), State-Aware GST Eligibility Checker & Policy RAG Vault.",
          "Direct Portal Links: jansamarth.in, kviconline.gov.in, nidhi-prayas.org, seedfund.startupindia.gov.in.",
        ],
      },
    ],
    speakerNotes:
      "Tab 3 moves founders from theory to cash collected — complete with a print-ready QR poster and CRM. Tab 4 was specifically redesigned to stay super simple: it automatically picks the #1 best scheme for the founder's current stage, lists exact documents and checkable Apply Steps, and tucks advanced tools (Mock Q&A, GST Checker, Policy Vault) neatly underneath.",
  },
  {
    number: 7,
    id: "pages-5-6",
    tag: "06 · PAGE BREAKDOWN · TABS 5 & 6",
    title: "Inside Daily Sprint & Market Intelligence Pages",
    subtitle:
      "Focused daily execution meets live Google Search grounded industry & competitor intelligence.",
    layout: "two-col",
    columns: [
      {
        badge: "PAGE 5 · DAILY SPRINT",
        heading: "DailySprintView (Habit & Execution)",
        accent: "emerald",
        items: [
          "Founder Execution Streak: Tracks consecutive active days to build launch momentum.",
          "Progress Overview: Live completion count & remaining focus minutes for today's sprint.",
          "Smart Task List: Check off concrete tasks tied to unit economics, customer calls, QR drops & Udyam prep.",
          "Custom Task Composer: Add your own action item with custom duration (10–240 min).",
          "Delete / Manage Tasks: Keep the daily list realistic and clutter-free for college schedules.",
          "Regenerate Sprint: Refresh tasks automatically whenever your idea, stage, or constraints change.",
        ],
      },
      {
        badge: "PAGE 6 · MARKET INTELLIGENCE (10 SECTIONS)",
        heading: "MarketIntelligenceView (Live Web Research)",
        accent: "gold",
        items: [
          "Structured Input Form: Industry, product, problem, country/state/city, customers, business model & optional competitors.",
          "Sections 1–2 (Sizing): Executive Overview + TAM / SAM / SOM in INR & USD + methodology & assumptions.",
          "Sections 3–4 (Growth): Separate YoY % vs CAGR indicators + interactive Recharts historical (5Y) & projected (3–5Y) charts.",
          "Sections 5–7 (Landscape): Trends, Indian regulations, seasonal demand, Competitor Comparison Table & demand verdict.",
          "Section 8 (Score): Weighted 7-factor Market Opportunity Score (0–100) visual gauge with reasoning per factor.",
          "Sections 9–10 (Action + Trust): ₹500–₹50K validation plan, 3 lean demand tests, clickable verified sources, saved history (12), PDF export & shortcut to Grants.",
        ],
      },
    ],
    speakerNotes:
      "Tab 5 converts strategy into small daily wins so students stay consistent. Tab 6 is our flagship upgrade: Market Intelligence uses Gemini with live Google Search grounding to produce a 10-section report where YoY growth and CAGR are NEVER confused, competitors are never invented, and every claim links back to a verified source.",
  },
  {
    number: 8,
    id: "global-features",
    tag: "07 · GLOBAL FEATURES & UX SYSTEM",
    title: "What Works Across Every Single Page",
    subtitle:
      "Shared intelligence, onboarding, multilingual switching, exports, and a high-contrast obsidian-black + shining-green design system.",
    layout: "module-map",
    cards: [
      {
        badge: "SETUP",
        title: "5-Step Onboarding Wizard",
        bullets: [
          "Voice/text idea capture in EN/HI/TA/BN",
          "Location, state GST class, capital & stage",
          "AI-built CapEx swaps & launch blueprint",
          "Editable anytime via 'New Idea' button",
        ],
        accent: "emerald",
      },
      {
        badge: "ALWAYS ON",
        title: "Floating Mitra AI Bot",
        bullets: [
          "Accessible from all 6 tabs via corner bot",
          "Context-aware starter prompts per active tab",
          "Auto-language switcher + unread badge",
          "Proactive check-in peek alerts",
        ],
        accent: "teal",
      },
      {
        badge: "COMPLIANCE",
        title: "GST Eligibility Checker",
        bullets: [
          "State-wise ₹10L / ₹20L / ₹40L logic",
          "Flags Section 24 compulsory triggers",
          "Covers Notif. 10/2019-CT & 34/2023-CT",
          "Explicitly marks edge cases for CA check",
        ],
        accent: "gold",
      },
      {
        badge: "EXPORTS",
        title: "One-Click Artifacts",
        bullets: [
          "Downloadable 12-slide .PPTX Pitch Deck",
          "Working Model PDF & Market Report PDF",
          "Beta Tester CSV & x402 Audit JSON",
          "Full Project Source ZIP download",
        ],
        accent: "emerald",
      },
      {
        badge: "SAFETY",
        title: "Isolated Dual Modes",
        bullets: [
          "Separate localStorage keys & receipt files",
          "Amber DEMO MODE banner vs Emerald REAL mode",
          "One-click Reset Demo / Reset Real",
          "Zero data bleed between sample & live",
        ],
        accent: "gold",
      },
      {
        badge: "DESIGN",
        title: "Obsidian + Shining Emerald",
        bullets: [
          "Deep #020504 canvas with #00E676 glow accents",
          "Bottom animated SVG glowing wave strokes",
          "Responsive tablet/mobile horizontal tab strip",
          "Print-clean white layouts for PDF/A4 posters",
        ],
        accent: "teal",
      },
    ],
    speakerNotes:
      "Beyond the 6 core pages, these 6 cross-cutting features tie the entire experience together — from the 5-step onboarding wizard and floating Mitra assistant to the GST checker, multi-format exports (.PPTX, PDF, CSV, JSON, ZIP), and our obsidian-black + shining-emerald visual identity.",
  },
  {
    number: 9,
    id: "architecture",
    tag: "08 · ARCHITECTURE & TECH STACK",
    title: "Full-Stack Architecture & Live API Surface",
    subtitle:
      "Clean React 19 SPA backed by an Express TypeScript server orchestrating Gemini AI, Google Search grounding, and HMAC-signed ledgers.",
    layout: "table",
    table: {
      headers: ["Layer / Endpoint", "Technology / Method", "Exact Purpose"],
      rows: [
        { cells: ["Frontend UI", "React 19 · TS · Vite 8 · Tailwind v4", "Modular SPA, Recharts SVGs, Lucide icons, offline localStorage"] },
        { cells: ["Backend Server", "Express 4 · server.ts (Node/TSX)", "API proxy, rate limits, static/Vite middleware, atomic ledger writes"] },
        { cells: ["AI Orchestration", "@google/genai Interactions API", "gemini-3.5-flash-lite (primary) · gemini-helium (fallback + search)"] },
        { cells: ["POST /api/cofounder/chat", "Hybrid Math + RAG + Gemini", "Multilingual chat with deterministic economics & citations"] },
        { cells: ["POST /api/onboarding/generate", "Gemini Structured Output", "5-step launch blueprint, CapEx swaps & beta copy"] },
        { cells: ["POST /api/market/analyze", "Google Search Grounding + JSON", "10-section report, URL citations, weighted Opportunity Score"] },
        { cells: ["POST /api/x402/buy & verify", "HMAC-SHA256 + Timing-Safe", "Capped micro-data purchase, signed receipt & tamper check"] },
        { cells: ["POST /api/grants/simulate", "Gemini + Live Traction Context", "Realistic banker/incubator mock Q&A in founder's language"] },
        { cells: ["GET /api/export/pdf & zip", "Server File Streams", "Working model PDF & full downloadable code archive"] },
      ],
    },
    footerNote: "Client-side Pitch Deck Export powered by PptxGenJS — generates real 16:9 PowerPoint (.pptx) directly in browser.",
    speakerNotes:
      "Here is the complete technical blueprint. Notice that every API key stays strictly server-side behind Express routes — the frontend never touches GEMINI_API_KEY directly. We also support automatic fallback from gemini-3.5-flash-lite to gemini-helium for resilience during live demos.",
  },
  {
    number: 10,
    id: "trust-security",
    tag: "09 · RELIABILITY, SECURITY & HONEST AI",
    title: "Built for Trust — Not Flashy Hallucinations",
    subtitle:
      "Concrete guardrails that separate Broke2Bankable from a wrapper prototype.",
    layout: "two-col",
    columns: [
      {
        badge: "DATA INTEGRITY RULES",
        heading: "Anti-Hallucination Safeguards",
        accent: "emerald",
        items: [
          "Never Confuses YoY vs CAGR: Separate KPI cards, formulas & chart overlays.",
          "Zero Fabricated Market Figures: If live search fails, UI shows clear error + Retry — never fake numbers.",
          "Verified Source Badges: Every market stat tagged Verified, Estimate, Projected, or Unavailable.",
          "URL Safety Check: Server strips any non-http/https citation link before rendering.",
          "No Invented Competitor Financials: Competitor tables clearly mark missing public pricing.",
          "Deterministic Unit Math: Margin, payback & daily profit targets calculated in code, not guessed by LLM.",
        ],
      },
      {
        badge: "APPLICATION SECURITY",
        heading: "Production-Grade Hardening",
        accent: "gold",
        items: [
          "Server-Side Key Isolation: GEMINI_API_KEY never exposed to browser bundle or UI inputs.",
          "Rate Limiting: Dedicated per-IP sliding windows for AI endpoints and x402 ledger calls.",
          "Strict Input Validation: Allow-listed enums (langs, categories, schemes, stages) & length caps.",
          "Atomic File Writes (0o600): Temp-file + rename prevents corrupted x402 receipt ledgers.",
          "Timing-Safe Signature Check: crypto.timingSafeEqual protects HMAC receipt verification.",
          "Safe Rendering Only: Zero dangerouslySetInnerHTML or innerHTML; React-only printable reports.",
        ],
      },
    ],
    speakerNotes:
      "Judges appreciate engineering rigor. Walk through 2–3 specifics here: deterministic profit math, zero fake market stats when search fails, URL sanitization, rate limits, and timing-safe HMAC verification.",
  },
  {
    number: 11,
    id: "demo-flow",
    tag: "10 · LIVE HACKATHON DEMO SCRIPT",
    title: "3-Minute End-to-End Judge Walkthrough",
    subtitle:
      "Follow this tight sequence to show every working capability live without wasting a second.",
    layout: "timeline",
    timeline: [
      {
        step: "01",
        time: "0:00 – 0:30",
        title: "Real vs Demo Isolation & Onboarding",
        detail: "Show clean Real-User Mode, toggle Demo Mode banner, and launch the 5-Step Wizard to generate a CapEx swap blueprint.",
      },
      {
        step: "02",
        time: "0:30 – 1:05",
        title: "Co-Founder Math & Hindi/English Chat",
        detail: "Ask Mitra 'daily target for ₹10,000 profit' or a Hindi question; expand Calculation Trace to prove grounded math + [RAG] citations.",
      },
      {
        step: "03",
        time: "1:05 – 1:50",
        title: "Live Market Intelligence Report",
        detail: "Open saved report or run live search: highlight TAM/SAM/SOM, YoY vs CAGR charts, competitors, 7-factor score & verified links.",
      },
      {
        step: "04",
        time: "1:50 – 2:20",
        title: "x402 Oracle Buy & Verify Receipt",
        detail: "Buy one ₹ micro-signal under the cap, watch Bayesian confidence jump, then verify receipt ID via HMAC checker.",
      },
      {
        step: "05",
        time: "2:20 – 2:45",
        title: "Beta QR Poster & #1 Ranked Grant",
        detail: "Show A4 QR poster + tester CRM, then jump to Grants to show #1 auto-selected scheme, checkable Apply Steps & GST checker.",
      },
      {
        step: "06",
        time: "2:45 – 3:00",
        title: "Sprint & Instant Exports",
        detail: "Tick a Daily Sprint task, then point to instant downloads: this .PPTX Pitch Deck, Market PDF, Audit JSON & Source ZIP.",
      },
    ],
    footerNote: "Pro tip: Pre-save 1 Market Intelligence report in localStorage before stepping on stage so you can demo both instant load and live search!",
    speakerNotes:
      "Stick strictly to the 3-minute timer. Pre-running one Market Intelligence report beforehand guarantees smooth pacing even if venue Wi-Fi fluctuates.",
  },
  {
    number: 12,
    id: "impact-roadmap",
    tag: "11 · IMPACT, BUSINESS MODEL & ROADMAP",
    title: "Scaling From Campus Side-Hustles to Bharat's MSME OS",
    subtitle:
      "Clear social impact for resource-strapped founders paired with sustainable monetization and a realistic 3-phase roadmap.",
    layout: "roadmap",
    cards: [
      {
        badge: "TARGET IMPACT",
        title: "Who Wins First",
        bullets: [
          "Tier-2/3 college innovators testing ideas inside ₹500–₹50K.",
          "First-time food, craft, agri & local service micro-founders.",
          "Incubators & DICs needing standardized, verified applicant data.",
          "Regional-language users underserved by English SaaS tools.",
        ],
        accent: "emerald",
      },
      {
        badge: "REVENUE MODEL",
        title: "Sustainable Unit Economics",
        bullets: [
          "Free Core Planner: Onboarding, Sprint, QR poster & Grant guide.",
          "Micro-Data Packs (x402): ₹5–₹25 pay-per-check local market signals.",
          "Campus / Incubator SaaS: White-label cohort tracking dashboards.",
          "Partner Integrations: Verified CA, Udyam & bank-ready DPR exports.",
        ],
        accent: "gold",
      },
      {
        badge: "NEXT 6 MONTHS",
        title: "Phase 2 → Phase 3 Roadmap",
        bullets: [
          "Q1: WhatsApp Bot & offline PWA install for low-bandwidth towns.",
          "Q2: UPI SMS/PDF statement parser → auto-fill grant order proofs.",
          "Q3: Cloud account sync, mentor sharing links & regional languages (MR/TE/KN).",
          "Q4: Live ONDC, GeM & hyperlocal mandi pricing API feeds.",
        ],
        accent: "teal",
      },
    ],
    stats: [
      { value: "₹0", label: "Core Entry Cost", sub: "Zero barrier for students" },
      { value: "100%", label: "Live & Working", sub: "All 6 modules deployed" },
      { value: "4→8+", label: "Languages Planned", sub: "Pan-India reach" },
      { value: "Ready", label: "Judge Q&A", sub: "Thank you!" },
    ],
    footerNote: "Broke2Bankable — Turn ₹500 hustle into bankable evidence. Download this deck as .PPTX anytime from the viewer.",
    speakerNotes:
      "Close with energy and clarity! Reiterate that every single module shown today is live and working in the browser right now — not Figma mockups. Thank the judges and invite questions on our math engine, GST rules, or x402 verification.",
  },
];
