import type { MarketDataStatus } from "../../types/market";

export function formatStatusMeta(status: MarketDataStatus): {
  label: string;
  className: string;
} {
  switch (status) {
    case "verified":
      return { label: "Verified source", className: "text-emerald-300" };
    case "projected":
      return { label: "Projected forecast", className: "text-[#7DD3FC]" };
    case "unavailable":
      return { label: "Data unavailable", className: "text-slate-400" };
    case "estimate":
    default:
      return { label: "Estimate", className: "text-[#FCD34D]" };
  }
}

export function DataStatusText({ status }: { status: MarketDataStatus }) {
  const meta = formatStatusMeta(status);
  return (
    <span className={`text-[11px] font-medium ${meta.className}`}>
      {meta.label}
    </span>
  );
}

export function getSafeExternalUrl(raw: string): string | null {
  if (!raw || typeof raw !== "string") return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function formatSignedPct(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return "N/A";
  const sign = val > 0 ? "+" : "";
  return `${sign}${val.toFixed(1)}%`;
}

export function formatShortInrCrore(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return "N/A";
  if (val >= 100000) return `₹${(val / 100000).toFixed(2)}L Cr`;
  if (val >= 1000) return `₹${(val / 1000).toFixed(1)}K Cr`;
  if (val >= 1) return `₹${val.toLocaleString("en-IN", { maximumFractionDigits: 1 })} Cr`;
  return `₹${(val * 100).toFixed(1)} L`;
}

export function formatShortUsdMillion(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return "N/A";
  if (val >= 1000) return `$${(val / 1000).toFixed(2)}B`;
  return `$${val.toLocaleString("en-US", { maximumFractionDigits: 1 })}M`;
}

export function formatReportDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}
