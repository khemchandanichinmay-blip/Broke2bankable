export type CurrencyCode = "INR" | "USD";
export type AgentLanguage = "hinglish" | "english";
export type NavTab = "overview" | "cashflow" | "goals" | "challenges";
export type BackgroundMode = "dynamic" | "calm" | "minimal";

export type TransactionType = "income" | "expense";

export type ExpenseCategory =
  | "Food & Chai"
  | "Transport"
  | "Hostel & Bills"
  | "Shopping"
  | "Study & Tools"
  | "Entertainment"
  | "Savings";

export type IncomeCategory =
  | "Allowance"
  | "Freelance"
  | "Internship"
  | "Refund"
  | "Side Hustle"
  | "Challenge Reward";

export type Category = ExpenseCategory | IncomeCategory;

export interface Transaction {
  id: string;
  title: string;
  category: Category;
  type: TransactionType;
  amount: number;
  date: string; // YYYY-MM-DD
  note?: string;
}

export interface BudgetLimit {
  category: ExpenseCategory;
  limit: number;
}

export interface SavingsGoal {
  id: string;
  name: string;
  target: number;
  current: number;
  deadline: string; // YYYY-MM-DD
  category: "Safety" | "Gear" | "Travel" | "Invest";
}

export interface MoneyChallenge {
  id: string;
  title: string;
  description: string;
  rewardAmount: number;
  difficulty: "Easy" | "Medium" | "Stretch";
  completed: boolean;
  completedAt?: string;
}

export interface CoachAction {
  label: string;
  type:
    | "deposit_goal"
    | "log_savings"
    | "open_cashflow"
    | "open_challenges"
    | "none";
  amount?: number;
  targetId?: string;
}

export interface CoachMessage {
  id: string;
  role: "assistant" | "user";
  text: string;
  timestamp: string;
  proactive?: boolean;
  headline?: string;
  tone?: "nudge" | "warning" | "celebration" | "strategy";
  suggestedAction?: CoachAction;
  quickReplies?: string[];
  actionUsed?: boolean;
}

export interface FinancialSnapshot {
  currency: CurrencyCode;
  totalIncome: number;
  totalExpenses: number;
  netBalance: number;
  savingsRate: number;
  monthlyRunwayMonths: number;
  completedChallenges: number;
  totalChallenges: number;
  goals: Array<{
    id: string;
    name: string;
    current: number;
    target: number;
    deadline: string;
  }>;
  budgets: Array<{
    category: string;
    spent: number;
    limit: number;
  }>;
  recentTransactions: Array<{
    title: string;
    category: string;
    type: TransactionType;
    amount: number;
    date: string;
  }>;
}

export interface AppState {
  currency: CurrencyCode;
  language: AgentLanguage;
  backgroundMode: BackgroundMode;
  transactions: Transaction[];
  budgets: BudgetLimit[];
  goals: SavingsGoal[];
  challenges: MoneyChallenge[];
}
