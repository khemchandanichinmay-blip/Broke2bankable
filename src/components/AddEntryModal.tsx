import { useState } from "react";
import { X } from "lucide-react";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "../data/seedData";
import { Category, CurrencyCode, Transaction, TransactionType } from "../types";

interface AddEntryModalProps {
  open: boolean;
  currency: CurrencyCode;
  onClose: () => void;
  onSubmit: (entry: Omit<Transaction, "id">) => void;
}

export function AddEntryModal({
  open,
  currency,
  onClose,
  onSubmit,
}: AddEntryModalProps) {
  const [type, setType] = useState<TransactionType>("expense");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<Category>("Food & Chai");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState("");

  if (!open) return null;

  const categories = type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    setCategory(nextType === "income" ? "Freelance" : "Food & Chai");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!title.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      return;
    }
    onSubmit({
      title: title.trim(),
      type,
      amount: Math.round(numericAmount),
      category,
      date,
      note: note.trim() || undefined,
    });
    setTitle("");
    setAmount("");
    setNote("");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-entry-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl bg-[#0D1420] border border-white/[0.12] p-6 animate-coach-in">
        <div className="flex items-center justify-between gap-4">
          <h2
            id="add-entry-title"
            className="font-display text-xl font-semibold text-white"
          >
            Log entry
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-white/[0.04] border border-white/[0.08]">
            <button
              type="button"
              onClick={() => handleTypeChange("expense")}
              className={`py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                type === "expense"
                  ? "bg-rose-500/20 text-rose-200 border border-rose-400/25"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Expense
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange("income")}
              className={`py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                type === "income"
                  ? "bg-emerald-500/20 text-emerald-200 border border-emerald-400/25"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Income
            </button>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1.5">Title</label>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                type === "income"
                  ? "e.g. Design gig payout"
                  : "e.g. Dinner with friends"
              }
              className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-white/[0.04] border border-white/[0.1] text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">
                Amount ({currency === "USD" ? "$" : "₹"})
              </label>
              <input
                type="number"
                required
                min={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder={currency === "USD" ? "25" : "450"}
                className="w-full px-3.5 py-2.5 rounded-lg text-sm font-mono tabular-nums bg-white/[0.04] border border-white/[0.1] text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Date</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg text-sm font-mono bg-white/[0.04] border border-white/[0.1] text-white focus:outline-none focus:border-emerald-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1.5">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as Category)}
              className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-slate-900 border border-white/[0.1] text-white focus:outline-none focus:border-emerald-400"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1.5">
              Note (optional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Short context for Aria"
              className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-white/[0.04] border border-white/[0.1] text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg text-xs font-semibold bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition-colors cursor-pointer"
            >
              Save entry
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
