import { useState } from "react";
import { RefreshCw, Search, UserCheck } from "lucide-react";
import type { FounderProfile } from "../../types/b2b";
import type { AnalysisScope, MarketAnalysisInput } from "../../types/market";

interface MarketInputFormProps {
  profile: FounderProfile;
  loading: boolean;
  initialInput?: MarketAnalysisInput | null;
  onAnalyze: (input: MarketAnalysisInput) => void;
}

const INDUSTRY_SUGGESTIONS = [
  "Food & Beverage",
  "FinTech",
  "EdTech",
  "Healthcare",
  "Retail & D2C",
  "Agriculture",
  "SaaS",
  "Apparel & Handicrafts",
  "Logistics & Mobility",
  "Home Services",
  "CleanTech & Solar",
  "Wellness & Fitness",
];

const BUSINESS_MODELS = [
  "",
  "B2C",
  "D2C",
  "B2B",
  "Subscription",
  "Marketplace",
  "Freemium",
  "Hybrid / Omnichannel",
];

const CATEGORY_TO_INDUSTRY: Record<FounderProfile["category"], string> = {
  food: "Food & Beverage",
  craft: "Retail & D2C",
  services: "Home Services",
  agri: "Agriculture",
  apparel: "Apparel & Handicrafts",
};

export function MarketInputForm({
  profile,
  loading,
  initialInput,
  onAnalyze,
}: MarketInputFormProps) {
  const [analysisScope, setAnalysisScope] = useState<AnalysisScope>(
    initialInput?.analysisScope ?? "product"
  );
  const [industry, setIndustry] = useState(initialInput?.industry ?? "");
  const [productName, setProductName] = useState(initialInput?.productName ?? "");
  const [businessDescription, setBusinessDescription] = useState(
    initialInput?.businessDescription ?? ""
  );
  const [country, setCountry] = useState(initialInput?.country ?? "India");
  const [state, setState] = useState(initialInput?.state ?? "");
  const [city, setCity] = useState(initialInput?.city ?? "");
  const [targetCustomers, setTargetCustomers] = useState(
    initialInput?.targetCustomers ?? ""
  );
  const [businessModel, setBusinessModel] = useState(
    initialInput?.businessModel ?? ""
  );
  const [competitors, setCompetitors] = useState(initialInput?.competitors ?? "");
  const [startingCapital, setStartingCapital] = useState<string>(
    initialInput?.startingCapital ? String(initialInput.startingCapital) : ""
  );
  const [validationError, setValidationError] = useState<string | null>(null);

  const canFillFromProfile = Boolean(profile.ideaTitle.trim());

  const handlePrefill = () => {
    setAnalysisScope("product");
    setIndustry(CATEGORY_TO_INDUSTRY[profile.category] || "Retail & D2C");
    setProductName(profile.ideaTitle);
    setBusinessDescription(
      profile.problemSolved || profile.ideaPitch || ""
    );
    setCountry("India");
    setState(profile.stateName || "");
    setCity(profile.city || "");
    setTargetCustomers(profile.targetCustomer || "");
    setStartingCapital(profile.capital > 0 ? String(profile.capital) : "");
    setValidationError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanIndustry = industry.trim();
    const cleanProduct = productName.trim();
    if (!cleanIndustry) {
      setValidationError("Please enter an industry to analyze.");
      return;
    }
    if (analysisScope === "product" && !cleanProduct) {
      setValidationError(
        "Please enter a product or service name, or switch to Entire Industry mode."
      );
      return;
    }

    const parsedCap = Number(startingCapital);
    setValidationError(null);
    onAnalyze({
      analysisScope,
      industry: cleanIndustry,
      productName: analysisScope === "product" ? cleanProduct : "",
      businessDescription: businessDescription.trim(),
      country: country.trim() || "India",
      state: state.trim(),
      city: city.trim(),
      targetCustomers: targetCustomers.trim(),
      businessModel: businessModel.trim() || undefined,
      competitors: competitors.trim() || undefined,
      startingCapital:
        startingCapital.trim() && Number.isFinite(parsedCap) && parsedCap >= 100
          ? Math.round(parsedCap)
          : undefined,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl bg-[#08130E]/85 border border-[#194230] p-5 sm:p-7 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#143325]">
        <div>
          <h2 className="font-display text-lg font-extrabold text-white">
            Research Brief
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Analyze an entire industry or a specific product within a target city, state, or country.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            role="tablist"
            aria-label="Analysis scope"
            className="inline-flex items-center p-1 rounded-lg bg-[#050C09] border border-[#194230]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={analysisScope === "product"}
              onClick={() => setAnalysisScope("product")}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                analysisScope === "product"
                  ? "bg-[#113224] text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Specific Product
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={analysisScope === "industry"}
              onClick={() => setAnalysisScope("industry")}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                analysisScope === "industry"
                  ? "bg-[#113224] text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Entire Industry
            </button>
          </div>

          {canFillFromProfile && (
            <button
              type="button"
              onClick={handlePrefill}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-[#4ADE80] bg-[#0C1F17] border border-[#1D4F39] hover:border-[#00E676] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5" />
              Use my venture
            </button>
          )}
        </div>
      </div>

      {/* Industry & Product */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="space-y-2">
          <label
            htmlFor="mi-industry"
            className="block text-xs font-semibold text-slate-200"
          >
            Industry <span className="text-[#F59E0B]">*</span>
          </label>
          <input
            id="mi-industry"
            type="text"
            list="mi-industry-list"
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
            placeholder="e.g. Food & Beverage, FinTech, EdTech, SaaS"
            className="w-full h-10 px-3.5 rounded-lg text-sm bg-[#050C09] border border-[#1D4F39] text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00E676]"
          />
          <datalist id="mi-industry-list">
            {INDUSTRY_SUGGESTIONS.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {INDUSTRY_SUGGESTIONS.slice(0, 6).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setIndustry(item)}
                className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  industry === item
                    ? "bg-[#00E676]/20 text-[#4ADE80] border border-[#00E676]/50"
                    : "bg-[#0C1F17]/70 text-slate-300 hover:text-white border border-transparent hover:border-[#1F5940]"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="mi-product"
            className="block text-xs font-semibold text-slate-200"
          >
            Product / Service Name{" "}
            {analysisScope === "product" ? (
              <span className="text-[#F59E0B]">*</span>
            ) : (
              <span className="text-slate-400 font-normal">(optional for industry scan)</span>
            )}
          </label>
          <input
            id="mi-product"
            type="text"
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            disabled={analysisScope === "industry"}
            placeholder={
              analysisScope === "industry"
                ? "Disabled in Entire Industry mode"
                : "e.g. Protein Poha Tiffin, UPI Bookkeeping App"
            }
            className="w-full h-10 px-3.5 rounded-lg text-sm bg-[#050C09] border border-[#1D4F39] text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00E676] disabled:opacity-45"
          />
          <p className="text-[11px] text-slate-400">
            {analysisScope === "product"
              ? "We assess both the broader industry and local demand for this specific product."
              : "We evaluate macro market size, YoY vs CAGR trends, regulations, and top players across the sector."}
          </p>
        </div>
      </div>

      {/* Business description */}
      <div className="space-y-1.5">
        <label
          htmlFor="mi-desc"
          className="block text-xs font-semibold text-slate-200"
        >
          Business Description / Problem Solved
        </label>
        <textarea
          id="mi-desc"
          rows={2}
          value={businessDescription}
          onChange={(e) => setBusinessDescription(e.target.value)}
          placeholder="What specific problem does your product or service solve, and why would customers switch?"
          className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[#050C09] border border-[#1D4F39] text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00E676] resize-y"
        />
      </div>

      {/* Geography */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <label
            htmlFor="mi-country"
            className="block text-xs font-semibold text-slate-200"
          >
            Country
          </label>
          <input
            id="mi-country"
            type="text"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            placeholder="India"
            className="w-full h-10 px-3.5 rounded-lg text-sm bg-[#050C09] border border-[#1D4F39] text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00E676]"
          />
        </div>
        <div className="space-y-1.5">
          <label
            htmlFor="mi-state"
            className="block text-xs font-semibold text-slate-200"
          >
            State
          </label>
          <input
            id="mi-state"
            type="text"
            value={state}
            onChange={(e) => setState(e.target.value)}
            placeholder="e.g. Rajasthan, Tamil Nadu"
            className="w-full h-10 px-3.5 rounded-lg text-sm bg-[#050C09] border border-[#1D4F39] text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00E676]"
          />
        </div>
        <div className="space-y-1.5">
          <label
            htmlFor="mi-city"
            className="block text-xs font-semibold text-slate-200"
          >
            City
          </label>
          <input
            id="mi-city"
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="e.g. Jaipur, Coimbatore, Siliguri"
            className="w-full h-10 px-3.5 rounded-lg text-sm bg-[#050C09] border border-[#1D4F39] text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00E676]"
          />
        </div>
      </div>

      {/* Customers, Model, Capital */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <label
            htmlFor="mi-customers"
            className="block text-xs font-semibold text-slate-200"
          >
            Target Customers
          </label>
          <input
            id="mi-customers"
            type="text"
            value={targetCustomers}
            onChange={(e) => setTargetCustomers(e.target.value)}
            placeholder="e.g. College students, Kirana owners"
            className="w-full h-10 px-3.5 rounded-lg text-sm bg-[#050C09] border border-[#1D4F39] text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00E676]"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="mi-model"
            className="block text-xs font-semibold text-slate-200"
          >
            Business Model <span className="text-slate-400 font-normal">(optional)</span>
          </label>
          <select
            id="mi-model"
            value={businessModel}
            onChange={(e) => setBusinessModel(e.target.value)}
            className="w-full h-10 px-3 rounded-lg text-sm bg-[#050C09] border border-[#1D4F39] text-white focus:outline-none focus:border-[#00E676]"
          >
            {BUSINESS_MODELS.map((m) => (
              <option key={m || "any"} value={m} className="bg-[#08130E] text-white">
                {m || "Not decided yet"}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="mi-capital"
            className="block text-xs font-semibold text-slate-200"
          >
            Starting Capital ₹ <span className="text-slate-400 font-normal">(optional)</span>
          </label>
          <input
            id="mi-capital"
            type="number"
            min={500}
            max={10000000}
            step={500}
            value={startingCapital}
            onChange={(e) => setStartingCapital(e.target.value)}
            placeholder="500 – 50,000 focus"
            className="w-full h-10 px-3.5 rounded-lg text-sm font-mono tabular-nums bg-[#050C09] border border-[#1D4F39] text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00E676]"
          />
        </div>
      </div>

      {/* Optional Competitors */}
      <div className="space-y-1.5">
        <label
          htmlFor="mi-competitors"
          className="block text-xs font-semibold text-slate-200"
        >
          Known Competitors <span className="text-slate-400 font-normal">(optional, comma-separated)</span>
        </label>
        <input
          id="mi-competitors"
          type="text"
          value={competitors}
          onChange={(e) => setCompetitors(e.target.value)}
          placeholder="e.g. Zomato Hyperpure, Khatabook, local tiffin providers"
          className="w-full h-10 px-3.5 rounded-lg text-sm bg-[#050C09] border border-[#1D4F39] text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00E676]"
        />
      </div>

      {validationError && (
        <div
          role="alert"
          className="rounded-lg px-4 py-2.5 bg-red-950/60 border border-red-500/40 text-xs text-red-200"
        >
          {validationError}
        </div>
      )}

      <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-slate-400">
          Researches live web sources (MSME, RBI, DPIIT, Invest India &amp; industry reports). Estimates are labeled explicitly.
        </p>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-sm font-bold emerald-shine-btn disabled:opacity-50 transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4ADE80]"
        >
          {loading ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              Researching Market…
            </>
          ) : (
            <>
              <Search className="w-4 h-4" />
              Analyze My Market
            </>
          )}
        </button>
      </div>
    </form>
  );
}
