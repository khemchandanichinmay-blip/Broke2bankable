import { Check } from "lucide-react";
import { formatMoney } from "../data/seedData";
import { CurrencyCode, MoneyChallenge } from "../types";

interface ChallengesViewProps {
  challenges: MoneyChallenge[];
  currency: CurrencyCode;
  onToggleChallenge: (id: string) => void;
}

export function ChallengesView({
  challenges,
  currency,
  onToggleChallenge,
}: ChallengesViewProps) {
  const completedCount = challenges.filter((c) => c.completed).length;
  const totalReward = challenges
    .filter((c) => c.completed)
    .reduce((acc, c) => acc + c.rewardAmount, 0);

  return (
    <div className="space-y-8 animate-surface-rise">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-white tracking-tight">
            Money challenges
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Short practical sprints that free up real cash. Completing one logs
            your saved amount and triggers Aria.
          </p>
        </div>
        <div className="text-sm text-slate-300 font-mono tabular-nums shrink-0">
          {completedCount}/{challenges.length} completed ·{" "}
          <span className="text-emerald-300">
            {formatMoney(totalReward, currency)} unlocked
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {challenges.map((ch) => (
          <div
            key={ch.id}
            className={`p-6 rounded-2xl backdrop-blur-xl border flex flex-col justify-between gap-5 transition-colors ${
              ch.completed
                ? "bg-emerald-950/25 border-emerald-500/30"
                : "bg-slate-900/55 border-white/[0.08]"
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                <span>{ch.difficulty}</span>
                <span className="font-mono tabular-nums text-emerald-300">
                  Est. +{formatMoney(ch.rewardAmount, currency)}
                </span>
              </div>
              <h2 className="mt-2 font-display text-lg font-semibold text-white">
                {ch.title}
              </h2>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                {ch.description}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onToggleChallenge(ch.id)}
              className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                ch.completed
                  ? "bg-emerald-500/15 text-emerald-200 border border-emerald-400/25 hover:bg-emerald-500/25"
                  : "bg-white/[0.07] text-slate-100 border border-white/[0.1] hover:bg-emerald-500 hover:text-slate-950 hover:border-emerald-400"
              }`}
            >
              {ch.completed && <Check className="w-3.5 h-3.5" />}
              {ch.completed ? "Completed" : "Mark completed"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
