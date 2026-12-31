import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  MessageSquare,
  Plus,
  RefreshCw,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatMoney, formatShortDate } from "../data/seedData";
import {
  CoachAction,
  CoachMessage,
  CurrencyCode,
  NavTab,
  Transaction,
} from "../types";
import { DerivedMetrics } from "../utils/snapshot";

interface OverviewViewProps {
  metrics: DerivedMetrics;
  currency: CurrencyCode;
  transactions: Transaction[];
  latestProactive: CoachMessage | null;
  coachLoading: boolean;
  coachError: string | null;
  onRefreshCoach: () => void;
  onOpenCoach: () => void;
  onExecuteAction: (action: CoachAction, messageId: string) => void;
  onQuickReply: (text: string) => void;
  onOpenAddModal: () => void;
  onNavigate: (tab: NavTab) => void;
}

const TONE_LABELS: Record<
  NonNullable<CoachMessage["tone"]>,
  { label: string; colorClass: string }
> = {
  nudge: { label: "Coach nudge", colorClass: "text-emerald-300" },
  warning: { label: "Heads up", colorClass: "text-amber-300" },
  celebration: { label: "Milestone", colorClass: "text-emerald-300" },
  strategy: { label: "Smart move", colorClass: "text-teal-300" },
};

export function OverviewView({
  metrics,
  currency,
  transactions,
  latestProactive,
  coachLoading,
  coachError,
  onRefreshCoach,
  onOpenCoach,
  onExecuteAction,
  onQuickReply,
  onOpenAddModal,
  onNavigate,
}: OverviewViewProps) {
  const recentTx = [...transactions]
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 6);

  const activeSpendCategories = metrics.budgetUsage
    .filter((b) => b.category !== "Savings")
    .sort((a, b) => b.spent - a.spent)
    .slice(0, 5);

  const toneInfo = latestProactive?.tone
    ? TONE_LABELS[latestProactive.tone]
    : TONE_LABELS.nudge;

  return (
    <div className="space-y-8 animate-surface-rise">
      {/* Hero Split: Net Position + Proactive Coach Spotlight */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Dominant Net Balance Panel */}
        <div className="xl:col-span-7 flex flex-col justify-between p-6 sm:p-8 rounded-2xl bg-slate-900/55 backdrop-blur-xl border border-white/[0.08]">
          <div>
            <p className="text-sm text-slate-400">Net available position</p>
            <h1 className="mt-2 font-display text-[clamp(2.4rem,4.4vw,3.75rem)] leading-[1.05] font-semibold tracking-tight text-white tabular-nums">
              {formatMoney(metrics.netBalance, currency)}
            </h1>
            <p className="mt-3 text-sm sm:text-[15px] text-slate-300 max-w-xl leading-relaxed">
              You are keeping{" "}
              <span className="font-mono tabular-nums text-emerald-300">
                {metrics.savingsRate}%
              </span>{" "}
              of your income this cycle
              {metrics.monthlyRunwayMonths > 0 ? (
                <>
                  {" "}
                  with roughly{" "}
                  <span className="font-mono tabular-nums text-white">
                    {metrics.monthlyRunwayMonths} months
                  </span>{" "}
                  of expense runway.
                </>
              ) : (
                "."
              )}
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenAddModal}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <Plus className="w-4 h-4" />
              Log transaction
            </button>
            <button
              type="button"
              onClick={onOpenCoach}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white/[0.06] text-slate-100 font-medium text-sm border border-white/[0.1] hover:bg-white/[0.11] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <MessageSquare className="w-4 h-4 text-emerald-300" />
              Talk to Aria
            </button>
          </div>
        </div>

        {/* Proactive AI Coach First-Contact Card */}
        <div className="xl:col-span-5 flex flex-col justify-between p-6 sm:p-7 rounded-2xl bg-slate-900/55 backdrop-blur-xl border border-emerald-500/20">
          <div>
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="font-medium text-slate-200">Aria</span>
                <span aria-hidden="true">·</span>
                <span className={toneInfo.colorClass}>{toneInfo.label}</span>
              </div>
              <button
                type="button"
                onClick={onRefreshCoach}
                disabled={coachLoading}
                className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-emerald-300 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                title="Ask Aria for a fresh proactive insight"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${coachLoading ? "animate-spin" : ""}`}
                />
                Fresh check-in
              </button>
            </div>

            {coachLoading && !latestProactive ? (
              <div className="mt-5 space-y-3" aria-live="polite">
                <div className="h-5 w-2/3 rounded bg-white/[0.07] animate-pulse" />
                <div className="h-4 w-full rounded bg-white/[0.05] animate-pulse" />
                <div className="h-4 w-5/6 rounded bg-white/[0.05] animate-pulse" />
                <p className="text-xs text-slate-400 pt-1">
                  Aria is reviewing your numbers to reach out first…
                </p>
              </div>
            ) : coachError && !latestProactive ? (
              <div className="mt-4 space-y-3">
                <h2 className="font-display text-lg font-semibold text-white">
                  Coach temporarily unavailable
                </h2>
                <p className="text-sm text-rose-300 leading-relaxed">
                  {coachError}
                </p>
                <button
                  type="button"
                  onClick={onRefreshCoach}
                  className="text-xs font-medium text-emerald-300 hover:text-emerald-200 underline underline-offset-4 cursor-pointer"
                >
                  Try again
                </button>
              </div>
            ) : latestProactive ? (
              <div className="mt-4">
                <h2 className="font-display text-xl font-semibold text-white tracking-tight text-balance">
                  {latestProactive.headline || "Quick money check-in"}
                </h2>
                <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">
                  {latestProactive.text}
                </p>
                {coachError && (
                  <p className="mt-2 text-xs text-rose-300">{coachError}</p>
                )}
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-400">
                Ready to check your cashflow and share your next best move.
              </p>
            )}
          </div>

          {latestProactive && (
            <div className="mt-6 pt-5 border-t border-white/[0.07] space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                {latestProactive.suggestedAction &&
                  latestProactive.suggestedAction.type !== "none" && (
                    <button
                      type="button"
                      disabled={latestProactive.actionUsed}
                      onClick={() =>
                        onExecuteAction(
                          latestProactive.suggestedAction!,
                          latestProactive.id
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-500/15 text-emerald-200 border border-emerald-400/25 hover:bg-emerald-500/25 transition-colors disabled:opacity-50 disabled:cursor-default cursor-pointer whitespace-nowrap"
                    >
                      {latestProactive.actionUsed
                        ? "Done"
                        : latestProactive.suggestedAction.label}
                      {!latestProactive.actionUsed && (
                        <ArrowRight className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}

                {latestProactive.quickReplies?.slice(0, 1).map((reply) => (
                  <button
                    key={reply}
                    type="button"
                    onClick={() => onQuickReply(reply)}
                    className="px-3 py-2 rounded-lg text-xs text-slate-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {reply}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Full-Width 4-Column Metric Strip with Hairline Dividers */}
      <section className="rounded-2xl bg-slate-900/50 backdrop-blur-xl border border-white/[0.08] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.07]">
        <div className="p-5 sm:p-6">
          <p className="text-xs text-slate-400">Total inflow</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
            {formatMoney(metrics.totalIncome, currency)}
          </p>
          <p className="mt-1 text-xs text-emerald-300">Active income stream</p>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-xs text-slate-400">Total outflow</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
            {formatMoney(metrics.totalExpenses, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {metrics.topSpendingCategory
              ? `Top: ${metrics.topSpendingCategory.category}`
              : "No spend logged yet"}
          </p>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-xs text-slate-400">Savings rate</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
            {metrics.savingsRate}%
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Target benchmark: 20%+
          </p>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-xs text-slate-400">Goals funded</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
            {metrics.goalCompletionPct}%
          </p>
          <p className="mt-1 text-xs text-slate-400 tabular-nums">
            {formatMoney(metrics.totalSavedInGoals, currency, true)} of{" "}
            {formatMoney(metrics.totalGoalTarget, currency, true)}
          </p>
        </div>
      </section>

      {/* Cashflow Trend Chart + Spending Allocation */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 p-6 rounded-2xl bg-slate-900/55 backdrop-blur-xl border border-white/[0.08] flex flex-col">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Cashflow rhythm
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Income vs expenses over recent weeks
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-400 shrink-0">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 bg-emerald-400 inline-block" />
                Inflow
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 bg-rose-400 inline-block" />
                Outflow
              </span>
            </div>
          </div>

          <div className="h-[250px] w-full mt-auto">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={metrics.weeklySeries}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="inflowGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10B981" stopOpacity={0.32} />
                    <stop offset="100%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="outflowGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#F43F5E" stopOpacity={0.22} />
                    <stop offset="100%" stopColor="#F43F5E" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke="rgba(148, 163, 184, 0.08)"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#94A3B8", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "#64748B", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatMoney(Number(v), currency, true)}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0F172A",
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: "10px",
                    fontSize: "12px",
                    color: "#F8FAFC",
                  }}
                  formatter={(value) => formatMoney(Number(value), currency)}
                />
                <Area
                  type="monotone"
                  dataKey="income"
                  name="Inflow"
                  stroke="#34D399"
                  strokeWidth={2}
                  fill="url(#inflowGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="expense"
                  name="Outflow"
                  stroke="#FB7185"
                  strokeWidth={2}
                  fill="url(#outflowGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Limits Summary */}
        <div className="lg:col-span-5 p-6 rounded-2xl bg-slate-900/55 backdrop-blur-xl border border-white/[0.08] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4 mb-5">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  Where money went
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Against your monthly category caps
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("cashflow")}
                className="text-xs text-emerald-300 hover:text-emerald-200 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Edit caps
              </button>
            </div>

            <div className="space-y-4">
              {activeSpendCategories.map((b) => {
                const over = b.pct > 100;
                const warn = b.pct >= 80 && !over;
                const barColor = over
                  ? "bg-rose-400"
                  : warn
                    ? "bg-amber-400"
                    : "bg-emerald-400";
                const statusText = over
                  ? "Over"
                  : warn
                    ? "Near limit"
                    : `${b.pct}%`;

                return (
                  <div key={b.category}>
                    <div className="flex items-baseline justify-between gap-2 text-xs mb-1.5">
                      <span className="text-slate-200 font-medium truncate">
                        {b.category}
                      </span>
                      <span className="font-mono tabular-nums text-slate-400 shrink-0">
                        <span className="text-slate-200">
                          {formatMoney(b.spent, currency)}
                        </span>{" "}
                        / {formatMoney(b.limit, currency)} ·{" "}
                        <span
                          className={
                            over
                              ? "text-rose-300"
                              : warn
                                ? "text-amber-300"
                                : "text-slate-400"
                          }
                        >
                          {statusText}
                        </span>
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                        style={{ width: `${Math.min(100, b.pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Recent Activity Ledger */}
      <section className="rounded-2xl bg-slate-900/55 backdrop-blur-xl border border-white/[0.08] overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-6 py-5 border-b border-white/[0.07]">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Recent activity
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Latest logged income and spending entries
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("cashflow")}
            className="text-xs font-medium text-emerald-300 hover:text-emerald-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            View full ledger
          </button>
        </div>

        {recentTx.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm text-slate-300">No entries recorded yet.</p>
            <button
              type="button"
              onClick={onOpenAddModal}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold text-xs hover:bg-emerald-400 cursor-pointer"
            >
              Log first entry
            </button>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.05]">
            {recentTx.map((tx) => {
              const isIncome = tx.type === "income";
              return (
                <div
                  key={tx.id}
                  className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-white/[0.025] transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        isIncome
                          ? "bg-emerald-500/12 text-emerald-300"
                          : "bg-white/[0.05] text-slate-300"
                      }`}
                    >
                      {isIncome ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-100 truncate">
                        {tx.title}
                      </p>
                      <p className="text-xs text-slate-400 truncate">
                        {tx.category} · {formatShortDate(tx.date)}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`font-mono text-sm font-semibold tabular-nums shrink-0 ${
                      isIncome ? "text-emerald-300" : "text-slate-200"
                    }`}
                  >
                    {isIncome ? "+" : "-"}
                    {formatMoney(tx.amount, currency)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
