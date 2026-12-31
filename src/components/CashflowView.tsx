import { useMemo, useState } from "react";
import { Download, Plus, Search, Trash2 } from "lucide-react";
import { formatMoney, formatShortDate } from "../data/seedData";
import {
  CurrencyCode,
  ExpenseCategory,
  Transaction,
  TransactionType,
} from "../types";
import { DerivedMetrics } from "../utils/snapshot";

interface CashflowViewProps {
  transactions: Transaction[];
  metrics: DerivedMetrics;
  currency: CurrencyCode;
  onAddEntry: () => void;
  onDeleteTransaction: (id: string) => void;
  onUpdateBudget: (category: ExpenseCategory, limit: number) => void;
  onExportCsv: () => void;
}

export function CashflowView({
  transactions,
  metrics,
  currency,
  onAddEntry,
  onDeleteTransaction,
  onUpdateBudget,
  onExportCsv,
}: CashflowViewProps) {
  const [filterType, setFilterType] = useState<"all" | TransactionType>("all");
  const [query, setQuery] = useState("");
  const [editingCat, setEditingCat] = useState<ExpenseCategory | null>(null);
  const [draftLimit, setDraftLimit] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions
      .filter((tx) => (filterType === "all" ? true : tx.type === filterType))
      .filter((tx) =>
        q
          ? tx.title.toLowerCase().includes(q) ||
            tx.category.toLowerCase().includes(q) ||
            (tx.note || "").toLowerCase().includes(q)
          : true
      )
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [transactions, filterType, query]);

  const startEditBudget = (category: ExpenseCategory, currentLimit: number) => {
    setEditingCat(category);
    setDraftLimit(String(currentLimit));
  };

  const commitBudget = () => {
    if (!editingCat) return;
    const val = Number(draftLimit);
    if (Number.isFinite(val) && val > 0) {
      onUpdateBudget(editingCat, Math.round(val));
    }
    setEditingCat(null);
  };

  return (
    <div className="space-y-8 animate-surface-rise">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-white tracking-tight">
            Cashflow and budgets
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Track every rupee or dollar moving in and tune monthly spending caps.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium text-slate-200 bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={onAddEntry}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add entry
          </button>
        </div>
      </div>

      {/* Editable Category Budgets */}
      <section className="rounded-2xl bg-slate-900/55 backdrop-blur-xl border border-white/[0.08] p-6">
        <div className="flex items-baseline justify-between gap-4 mb-5">
          <h2 className="font-display text-lg font-semibold text-white">
            Monthly category caps
          </h2>
          <p className="text-xs text-slate-400">
            Click any cap amount to adjust
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-5">
          {metrics.budgetUsage
            .filter((b) => b.category !== "Savings")
            .map((b) => {
              const over = b.pct > 100;
              const warn = b.pct >= 80 && !over;
              const barColor = over
                ? "bg-rose-400"
                : warn
                  ? "bg-amber-400"
                  : "bg-emerald-400";

              return (
                <div key={b.category} className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="text-slate-200 font-medium truncate">
                      {b.category}
                    </span>

                    {editingCat === b.category ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={100}
                          autoFocus
                          value={draftLimit}
                          onChange={(e) => setDraftLimit(e.target.value)}
                          onBlur={commitBudget}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") commitBudget();
                            if (e.key === "Escape") setEditingCat(null);
                          }}
                          className="w-24 px-2 py-0.5 text-xs font-mono tabular-nums rounded bg-slate-800 border border-emerald-400/60 text-white focus:outline-none"
                        />
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => startEditBudget(b.category, b.limit)}
                        className="font-mono text-xs tabular-nums text-slate-400 hover:text-emerald-300 transition-colors cursor-pointer shrink-0"
                      >
                        {formatMoney(b.spent, currency)} /{" "}
                        <span className="underline decoration-white/20 underline-offset-4 text-slate-200">
                          {formatMoney(b.limit, currency)}
                        </span>
                      </button>
                    )}
                  </div>
                  <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                      style={{ width: `${Math.min(100, b.pct)}%` }}
                    />
                  </div>
                  <p
                    className={`text-xs ${
                      over
                        ? "text-rose-300"
                        : warn
                          ? "text-amber-300"
                          : "text-slate-400"
                    }`}
                  >
                    {over
                      ? `Over budget by ${formatMoney(b.spent - b.limit, currency)}`
                      : warn
                        ? `${b.pct}% used — watch this category`
                        : `${formatMoney(Math.max(0, b.limit - b.spent), currency)} remaining`}
                  </p>
                </div>
              );
            })}
        </div>
      </section>

      {/* Filter Toolbar + Transaction Table */}
      <section className="rounded-2xl bg-slate-900/55 backdrop-blur-xl border border-white/[0.08] overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-white/[0.04] border border-white/[0.07] self-start">
            {(["all", "income", "expense"] as const).map((tab) => {
              const active = filterType === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilterType(tab)}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap capitalize ${
                    active
                      ? "bg-emerald-500 text-slate-950"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title or category"
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg bg-white/[0.04] border border-white/[0.08] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-400/60"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm text-slate-300">
              No transactions match your current filter.
            </p>
            {(query || filterType !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setFilterType("all");
                }}
                className="mt-3 text-xs font-medium text-emerald-300 hover:text-emerald-200 underline underline-offset-4 cursor-pointer"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="border-b border-white/[0.07] text-xs text-slate-400 font-medium">
                  <th className="py-3 px-6">Entry</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-6 text-right w-16">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] text-sm">
                {filtered.map((tx) => {
                  const isIncome = tx.type === "income";
                  return (
                    <tr
                      key={tx.id}
                      className="hover:bg-white/[0.025] transition-colors"
                    >
                      <td className="py-3.5 px-6 font-medium text-slate-100">
                        {tx.title}
                      </td>
                      <td className="py-3.5 px-4 text-slate-400">
                        {tx.category}
                      </td>
                      <td className="py-3.5 px-4 text-slate-400 font-mono text-xs tabular-nums">
                        {formatShortDate(tx.date)}
                      </td>
                      <td
                        className={`py-3.5 px-4 text-right font-mono font-semibold tabular-nums ${
                          isIncome ? "text-emerald-300" : "text-slate-200"
                        }`}
                      >
                        {isIncome ? "+" : "-"}
                        {formatMoney(tx.amount, currency)}
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteTransaction(tx.id)}
                          aria-label={`Delete ${tx.title}`}
                          className="p-1.5 rounded-md text-slate-500 hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
