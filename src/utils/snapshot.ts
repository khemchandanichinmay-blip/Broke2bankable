import { AppState, ExpenseCategory, FinancialSnapshot } from "../types";

export interface DerivedMetrics {
  totalIncome: number;
  totalExpenses: number;
  netBalance: number;
  savingsRate: number;
  monthlyRunwayMonths: number;
  totalSavedInGoals: number;
  totalGoalTarget: number;
  goalCompletionPct: number;
  categorySpend: Record<ExpenseCategory, number>;
  budgetUsage: Array<{
    category: ExpenseCategory;
    spent: number;
    limit: number;
    pct: number;
  }>;
  topSpendingCategory: { category: ExpenseCategory; spent: number } | null;
  weeklySeries: Array<{
    label: string;
    income: number;
    expense: number;
    net: number;
  }>;
  snapshot: FinancialSnapshot;
}

export function computeMetrics(state: AppState): DerivedMetrics {
  const totalIncome = state.transactions
    .filter((t) => t.type === "income")
    .reduce((acc, t) => acc + t.amount, 0);

  const totalExpenses = state.transactions
    .filter((t) => t.type === "expense")
    .reduce((acc, t) => acc + t.amount, 0);

  const netBalance = totalIncome - totalExpenses;
  const savingsRate =
    totalIncome > 0
      ? Math.max(0, Math.round(((totalIncome - totalExpenses) / totalIncome) * 100))
      : 0;

  const monthlyRunwayMonths =
    totalExpenses > 0
      ? Number(Math.max(0, netBalance / totalExpenses).toFixed(1))
      : 0;

  const categorySpend: Record<ExpenseCategory, number> = {
    "Food & Chai": 0,
    Transport: 0,
    "Hostel & Bills": 0,
    Shopping: 0,
    "Study & Tools": 0,
    Entertainment: 0,
    Savings: 0,
  };

  for (const tx of state.transactions) {
    if (tx.type === "expense" && tx.category in categorySpend) {
      categorySpend[tx.category as ExpenseCategory] += tx.amount;
    }
  }

  const budgetUsage = state.budgets.map((b) => {
    const spent = categorySpend[b.category] || 0;
    const pct = b.limit > 0 ? Math.round((spent / b.limit) * 100) : 0;
    return {
      category: b.category,
      spent,
      limit: b.limit,
      pct,
    };
  });

  const nonSavingCategories = budgetUsage
    .filter((b) => b.category !== "Savings" && b.spent > 0)
    .sort((a, b) => b.spent - a.spent);

  const topSpendingCategory =
    nonSavingCategories.length > 0
      ? {
          category: nonSavingCategories[0].category,
          spent: nonSavingCategories[0].spent,
        }
      : null;

  const totalSavedInGoals = state.goals.reduce((acc, g) => acc + g.current, 0);
  const totalGoalTarget = state.goals.reduce((acc, g) => acc + g.target, 0);
  const goalCompletionPct =
    totalGoalTarget > 0
      ? Math.min(100, Math.round((totalSavedInGoals / totalGoalTarget) * 100))
      : 0;

  // Build 4-week rolling cashflow chart series
  const today = new Date();
  const buckets = [
    { label: "3 wks ago", min: 15, max: 28, income: 0, expense: 0 },
    { label: "2 wks ago", min: 8, max: 14, income: 0, expense: 0 },
    { label: "Last week", min: 3, max: 7, income: 0, expense: 0 },
    { label: "Recent", min: 0, max: 2, income: 0, expense: 0 },
  ];

  for (const tx of state.transactions) {
    const d = new Date(`${tx.date}T00:00:00`);
    const diffDays = Math.floor((today.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
    const bucket = buckets.find((b) => diffDays >= b.min && diffDays <= b.max) || buckets[0];
    if (tx.type === "income") {
      bucket.income += tx.amount;
    } else {
      bucket.expense += tx.amount;
    }
  }

  const weeklySeries = buckets.map((b) => ({
    label: b.label,
    income: Math.round(b.income),
    expense: Math.round(b.expense),
    net: Math.round(b.income - b.expense),
  }));

  const sortedRecent = [...state.transactions]
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 8);

  const snapshot: FinancialSnapshot = {
    currency: state.currency,
    totalIncome,
    totalExpenses,
    netBalance,
    savingsRate,
    monthlyRunwayMonths,
    completedChallenges: state.challenges.filter((c) => c.completed).length,
    totalChallenges: state.challenges.length,
    goals: state.goals.map((g) => ({
      id: g.id,
      name: g.name,
      current: g.current,
      target: g.target,
      deadline: g.deadline,
    })),
    budgets: budgetUsage.map((b) => ({
      category: b.category,
      spent: b.spent,
      limit: b.limit,
    })),
    recentTransactions: sortedRecent.map((t) => ({
      title: t.title,
      category: t.category,
      type: t.type,
      amount: t.amount,
      date: t.date,
    })),
  };

  return {
    totalIncome,
    totalExpenses,
    netBalance,
    savingsRate,
    monthlyRunwayMonths,
    totalSavedInGoals,
    totalGoalTarget,
    goalCompletionPct,
    categorySpend,
    budgetUsage,
    topSpendingCategory,
    weeklySeries,
    snapshot,
  };
}

export function exportTransactionsToCsv(state: AppState): void {
  const csvCell = (raw: string | number): string => {
    const str = String(raw ?? "");
    const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const header = ["Date", "Title", "Type", "Category", "Amount", "Currency", "Note"];
  const rows = state.transactions
    .slice()
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .map((tx) => [
      csvCell(tx.date),
      csvCell(tx.title),
      csvCell(tx.type),
      csvCell(tx.category),
      csvCell(tx.amount),
      csvCell(state.currency),
      csvCell(tx.note || ""),
    ]);

  const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `broke2bankable-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
