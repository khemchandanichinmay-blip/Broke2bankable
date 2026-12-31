import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { formatMoney, formatShortDate } from "../data/seedData";
import { CurrencyCode, SavingsGoal } from "../types";

interface GoalsViewProps {
  goals: SavingsGoal[];
  currency: CurrencyCode;
  onDepositGoal: (goalId: string, amount: number) => void;
  onCreateGoal: (goal: Omit<SavingsGoal, "id" | "current">) => void;
  onDeleteGoal: (goalId: string) => void;
}

export function GoalsView({
  goals,
  currency,
  onDepositGoal,
  onCreateGoal,
  onDeleteGoal,
}: GoalsViewProps) {
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [deadline, setDeadline] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 4);
    return d.toISOString().slice(0, 10);
  });
  const [category, setCategory] = useState<SavingsGoal["category"]>("Safety");

  const quickStepSmall = currency === "USD" ? 10 : 500;
  const quickStepLarge = currency === "USD" ? 50 : 2000;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericTarget = Number(target);
    if (!name.trim() || !Number.isFinite(numericTarget) || numericTarget <= 0) {
      return;
    }
    onCreateGoal({
      name: name.trim(),
      target: Math.round(numericTarget),
      deadline,
      category,
    });
    setName("");
    setTarget("");
    setShowCreate(false);
  };

  return (
    <div className="space-y-8 animate-surface-rise">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-white tracking-tight">
            Savings milestones
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Fund real targets one deposit at a time. Aria tracks your momentum.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          New goal
        </button>
      </div>

      {showCreate && (
        <form
          onSubmit={handleSubmit}
          className="p-6 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-emerald-500/25 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end"
        >
          <div className="lg:col-span-2">
            <label className="block text-xs text-slate-400 mb-1.5">
              Goal name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Emergency cushion"
              className="w-full px-3.5 py-2 rounded-lg text-sm bg-white/[0.04] border border-white/[0.1] text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">
              Target amount
            </label>
            <input
              type="number"
              required
              min={10}
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder={currency === "USD" ? "500" : "10000"}
              className="w-full px-3.5 py-2 rounded-lg text-sm font-mono tabular-nums bg-white/[0.04] border border-white/[0.1] text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">
              Target date
            </label>
            <input
              type="date"
              required
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg text-sm font-mono bg-white/[0.04] border border-white/[0.1] text-white focus:outline-none focus:border-emerald-400"
            />
          </div>
          <div className="flex items-center gap-2">
            <select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as SavingsGoal["category"])
              }
              className="px-2.5 py-2 rounded-lg text-sm bg-slate-800 border border-white/[0.1] text-white focus:outline-none"
            >
              <option value="Safety">Safety</option>
              <option value="Gear">Gear</option>
              <option value="Invest">Invest</option>
              <option value="Travel">Travel</option>
            </select>
            <button
              type="submit"
              className="flex-1 px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-500 text-slate-950 hover:bg-emerald-400 cursor-pointer whitespace-nowrap"
            >
              Create
            </button>
          </div>
        </form>
      )}

      {goals.length === 0 ? (
        <div className="p-12 rounded-2xl bg-slate-900/55 border border-white/[0.08] text-center">
          <p className="text-sm text-slate-300">
            No savings goals yet. Create your first milestone to start tracking.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {goals.map((goal) => {
            const pct =
              goal.target > 0
                ? Math.min(100, Math.round((goal.current / goal.target) * 100))
                : 0;
            const remaining = Math.max(0, goal.target - goal.current);
            const done = remaining === 0;

            return (
              <div
                key={goal.id}
                className="p-6 rounded-2xl bg-slate-900/55 backdrop-blur-xl border border-white/[0.08] flex flex-col justify-between gap-6"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-400">
                        {goal.category} · Due {formatShortDate(goal.deadline)}
                      </p>
                      <h2 className="mt-1 font-display text-xl font-semibold text-white">
                        {goal.name}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteGoal(goal.id)}
                      aria-label={`Delete ${goal.name}`}
                      className="p-1.5 rounded-md text-slate-500 hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mt-5 flex items-baseline justify-between gap-3">
                    <span className="font-mono text-2xl font-semibold text-white tabular-nums">
                      {formatMoney(goal.current, currency)}
                    </span>
                    <span className="font-mono text-xs text-slate-400 tabular-nums">
                      of {formatMoney(goal.target, currency)} ({pct}%)
                    </span>
                  </div>

                  <div className="mt-3 h-2 w-full rounded-full bg-white/[0.07] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        done ? "bg-emerald-300" : "bg-emerald-500"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-slate-400">
                    {done
                      ? "Goal completed. Ready to move into your next milestone."
                      : `${formatMoney(remaining, currency)} left to reach target`}
                  </p>
                </div>

                {!done && (
                  <div className="flex items-center gap-2.5 pt-4 border-t border-white/[0.07]">
                    <button
                      type="button"
                      onClick={() => onDepositGoal(goal.id, quickStepSmall)}
                      className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-500/15 text-emerald-200 border border-emerald-400/25 hover:bg-emerald-500/25 transition-colors cursor-pointer whitespace-nowrap tabular-nums"
                    >
                      + {formatMoney(quickStepSmall, currency)}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDepositGoal(goal.id, quickStepLarge)}
                      className="px-3.5 py-2 rounded-lg text-xs font-medium text-slate-200 bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.09] transition-colors cursor-pointer whitespace-nowrap tabular-nums"
                    >
                      + {formatMoney(quickStepLarge, currency)}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
