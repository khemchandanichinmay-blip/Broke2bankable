import { AlertTriangle, CheckCircle2, Info, Scale } from "lucide-react";
import {
  ALL_INDIAN_STATES_UTS,
  DEFAULT_GST_FLAGS,
  evaluateGstEligibility,
  GstProfileFlags,
  SupplyType,
} from "../lib/gst";
import { computeJevUnitStats } from "../lib/pipeline";
import { FounderProfile } from "../types/b2b";

interface GstEligibilityCheckerProps {
  profile: FounderProfile;
  onUpdateGstProfile: (patch: {
    stateName?: string;
    gstCategory?: SupplyType;
    gstProfile?: GstProfileFlags;
  }) => void;
}

export function GstEligibilityChecker({
  profile,
  onUpdateGstProfile,
}: GstEligibilityCheckerProps) {
  const stats = computeJevUnitStats(profile);
  const flags: GstProfileFlags = profile.gstProfile || DEFAULT_GST_FLAGS;
  const supplyType: SupplyType = profile.unitEconomics.gstCategory;
  const stateName = profile.stateName || "Rajasthan";

  const assessment = evaluateGstEligibility({
    stateName,
    supplyType,
    aggregateTurnover: stats.projectedAnnualTurnover,
    ...flags,
  });

  const toggleFlag = (key: keyof GstProfileFlags) => {
    const next = { ...flags, [key]: !flags[key] };
    if (key === "sellsViaEcommerce" && !next.sellsViaEcommerce) {
      next.hasEcoEnrolment = false;
    }
    onUpdateGstProfile({ gstProfile: next });
  };

  const statusStyles = {
    LIKELY_REQUIRED: {
      box: "bg-red-950/50 border-red-500/50 text-red-100",
      badge: "bg-red-500/20 text-red-200 border-red-400/40",
      icon: <AlertTriangle className="w-4 h-4 text-red-300 shrink-0 mt-0.5" />,
    },
    VERIFY_REQUIRED: {
      box: "bg-[#3B2606]/70 border-[#F59E0B]/50 text-[#FEF3C7]",
      badge: "bg-[#F59E0B]/20 text-[#FCD34D] border-[#F59E0B]/40",
      icon: <Info className="w-4 h-4 text-[#FCD34D] shrink-0 mt-0.5" />,
    },
    APPROACHING: {
      box: "bg-[#3B2606]/70 border-[#F59E0B]/50 text-[#FEF3C7]",
      badge: "bg-[#F59E0B]/20 text-[#FCD34D] border-[#F59E0B]/40",
      icon: <AlertTriangle className="w-4 h-4 text-[#FCD34D] shrink-0 mt-0.5" />,
    },
    BELOW_THRESHOLD_CONDITIONAL: {
      box: "bg-[#0F2940]/80 border-[#00E676]/40 text-slate-100",
      badge: "bg-[#00E676]/15 text-[#4ADE80] border-[#00E676]/40",
      icon: <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0 mt-0.5" />,
    },
  }[assessment.status];

  return (
    <section className="rounded-2xl bg-[#08130E]/85 backdrop-blur-xl border border-[#194230] p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-extrabold text-[#4ADE80] flex items-center gap-2">
            <Scale className="w-4 h-4 text-[#F59E0B]" />
            GST Registration Eligibility Checker
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            State, supply-type, e-commerce, and Section 24 compulsory rule check — not a blanket ₹40L/₹20L assumption.
          </p>
        </div>
        <span
          className={`self-start sm:self-auto px-3 py-1 rounded-md border font-mono text-[11px] font-bold uppercase tracking-wide ${statusStyles.badge}`}
        >
          {assessment.thresholdLabel}
        </span>
      </div>

      {/* Inputs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-200 mb-1.5">
            State / Union Territory
          </label>
          <select
            value={stateName}
            onChange={(e) => onUpdateGstProfile({ stateName: e.target.value })}
            className="w-full px-3 py-2 rounded-lg text-xs bg-[#0C1F17]/90 border border-[#1D4F39] text-slate-100 focus:outline-none focus:border-[#00E676]"
          >
            {ALL_INDIAN_STATES_UTS.map((st) => (
              <option key={st} value={st} className="bg-[#08130E] text-slate-100">
                {st}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-200 mb-1.5">
            Type of Supply
          </label>
          <select
            value={supplyType}
            onChange={(e) =>
              onUpdateGstProfile({ gstCategory: e.target.value as SupplyType })
            }
            className="w-full px-3 py-2 rounded-lg text-xs bg-[#0C1F17]/90 border border-[#1D4F39] text-slate-100 focus:outline-none focus:border-[#00E676]"
          >
            <option value="goods" className="bg-[#08130E] text-slate-100">
              Exclusive goods only
            </option>
            <option value="services" className="bg-[#08130E] text-slate-100">
              Services only
            </option>
            <option value="mixed" className="bg-[#08130E] text-slate-100">
              Mixed (goods + services)
            </option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-200 mb-1.5">
            Projected Annual Turnover
          </label>
          <div className="px-3 py-2 rounded-lg text-xs font-mono tabular-nums bg-[#06100C] border border-[#194230] text-[#4ADE80]">
            ₹{Math.round(stats.projectedAnnualTurnover).toLocaleString("en-IN")} / yr
            <span className="text-slate-400 font-sans ml-1.5">
              (PAN-wide basis)
            </span>
          </div>
        </div>
      </div>

      {/* Compulsory / Exception Triggers */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
        <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#0C1F17]/70 border border-[#1D4F39] cursor-pointer hover:border-[#00E676]">
          <input
            type="checkbox"
            checked={flags.interStateSupply}
            onChange={() => toggleFlag("interStateSupply")}
            className="mt-0.5 accent-[#F59E0B]"
          />
          <span>
            <strong className="text-slate-100">Inter-state taxable sales</strong>
            <span className="block text-slate-400 mt-0.5">
              Shipping or billing customers outside {stateName} (Section 24(i) / Notif. 10/2017-IT).
            </span>
          </span>
        </label>

        <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#0C1F17]/70 border border-[#1D4F39] cursor-pointer hover:border-[#00E676]">
          <input
            type="checkbox"
            checked={flags.sellsViaEcommerce}
            onChange={() => toggleFlag("sellsViaEcommerce")}
            className="mt-0.5 accent-[#F59E0B]"
          />
          <span>
            <strong className="text-slate-100">Selling via e-commerce operator (ECO)</strong>
            <span className="block text-slate-400 mt-0.5">
              Platforms like Amazon, Flipkart, Meesho, or ONDC collecting TCS (Section 24(ix)).
            </span>
          </span>
        </label>

        {flags.sellsViaEcommerce && supplyType === "goods" && !flags.interStateSupply && (
          <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#1B2D4E]/90 border border-[#00E676]/40 cursor-pointer md:col-span-2">
            <input
              type="checkbox"
              checked={flags.hasEcoEnrolment}
              onChange={() => toggleFlag("hasEcoEnrolment")}
              className="mt-0.5 accent-[#00E676]"
            />
            <span>
              <strong className="text-[#4ADE80]">
                I have obtained a GST Portal Enrolment Number using my PAN
              </strong>
              <span className="block text-slate-300 mt-0.5">
                Mandatory prerequisite under CBIC Notif. 34/2023-CT (31 Jul 2023, eff. 1 Oct 2023) for unregistered intra-state goods sellers on ECOs (single state/UT only).
              </span>
            </span>
          </label>
        )}

        <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#0C1F17]/70 border border-[#1D4F39] cursor-pointer hover:border-[#00E676]">
          <input
            type="checkbox"
            checked={flags.excludedGoods}
            onChange={() => toggleFlag("excludedGoods")}
            className="mt-0.5 accent-[#F59E0B]"
          />
          <span>
            <strong className="text-slate-100">Excluded goods category</strong>
            <span className="block text-slate-400 mt-0.5">
              Ice cream, pan masala, tobacco, fly ash/building bricks, or roofing tiles (Notif. 10/2019-CT & 03/2022-CT).
            </span>
          </span>
        </label>

        <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#0C1F17]/70 border border-[#1D4F39] cursor-pointer hover:border-[#00E676]">
          <input
            type="checkbox"
            checked={flags.reverseChargeOrAgent}
            onChange={() => toggleFlag("reverseChargeOrAgent")}
            className="mt-0.5 accent-[#F59E0B]"
          />
          <span>
            <strong className="text-slate-100">RCM, agent, or casual/non-resident supply</strong>
            <span className="block text-slate-400 mt-0.5">
              Reverse Charge liability, acting as an agent, or temporary stall outside registered state (Section 24).
            </span>
          </span>
        </label>
      </div>

      {/* Live Verdict */}
      <div className={`rounded-xl border p-4 space-y-2.5 text-xs ${statusStyles.box}`}>
        <div className="flex items-start gap-2.5">
          {statusStyles.icon}
          <div className="space-y-1.5">
            <p className="font-display text-sm font-extrabold">
              {assessment.headline}
            </p>
            <ul className="list-disc pl-4 space-y-1 opacity-95">
              {assessment.reasons.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
            <p className="pt-1 font-medium">
              <strong>Next step:</strong> {assessment.nextSteps[0]}
            </p>
          </div>
        </div>
      </div>

      {/* Dated Official References */}
      <div className="space-y-2">
        <p className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider">
          Official Dated References
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {assessment.references.map((ref) => (
            <div
              key={`${ref.citation}-${ref.date}`}
              className="rounded-xl bg-[#06100C] border border-[#143325] p-3 text-[11px] space-y-1"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-semibold text-[#4ADE80]">
                  {ref.citation}
                </span>
                <span className="font-mono text-[10px] text-[#FBBF24] shrink-0">
                  {ref.id}
                </span>
              </div>
              <p className="font-mono text-[10px] text-slate-400">
                Issued: {ref.date} · Effective: {ref.effectiveFrom}
              </p>
              <p className="text-slate-300 leading-relaxed">{ref.summary}</p>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-slate-500 pt-1">
          Informational check only — not legal or tax advice. GST rules and notifications are updated periodically; verify current requirements on <span className="font-mono text-slate-400">gst.gov.in</span> or with a Chartered Accountant.
        </p>
      </div>
    </section>
  );
}
