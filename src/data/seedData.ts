import {
  AppState,
  Category,
  CurrencyCode,
  ExpenseCategory,
  IncomeCategory,
} from "../types";

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  "Food & Chai",
  "Transport",
  "Hostel & Bills",
  "Shopping",
  "Study & Tools",
  "Entertainment",
  "Savings",
];

export const INCOME_CATEGORIES: IncomeCategory[] = [
  "Allowance",
  "Freelance",
  "Internship",
  "Side Hustle",
  "Refund",
  "Challenge Reward",
];

export const ALL_CATEGORIES: Category[] = [
  ...EXPENSE_CATEGORIES,
  ...INCOME_CATEGORIES,
];

function daysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

function monthsAhead(months: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

export const INITIAL_STATE: AppState = {
  currency: "INR",
  language: "hinglish",
  backgroundMode: "dynamic",
  transactions: [
    {
      id: "tx-1",
      title: "Monthly Hostel Allowance",
      category: "Allowance",
      type: "income",
      amount: 12000,
      date: daysAgo(18),
    },
    {
      id: "tx-2",
      title: "Landing Page Freelance Gig",
      category: "Freelance",
      type: "income",
      amount: 6500,
      date: daysAgo(10),
    },
    {
      id: "tx-3",
      title: "Mess & Wi-Fi Share",
      category: "Hostel & Bills",
      type: "expense",
      amount: 4200,
      date: daysAgo(16),
    },
    {
      id: "tx-4",
      title: "Late Night Swiggy Order",
      category: "Food & Chai",
      type: "expense",
      amount: 640,
      date: daysAgo(2),
    },
    {
      id: "tx-5",
      title: "Campus Canteen & Cold Coffee",
      category: "Food & Chai",
      type: "expense",
      amount: 1480,
      date: daysAgo(6),
    },
    {
      id: "tx-6",
      title: "Weekend Cafe & Snacks",
      category: "Food & Chai",
      type: "expense",
      amount: 920,
      date: daysAgo(1),
    },
    {
      id: "tx-7",
      title: "Auto & Metro Pass",
      category: "Transport",
      type: "expense",
      amount: 850,
      date: daysAgo(11),
    },
    {
      id: "tx-8",
      title: "Cloud Hosting & Domain",
      category: "Study & Tools",
      type: "expense",
      amount: 799,
      date: daysAgo(8),
    },
    {
      id: "tx-9",
      title: "Movie Night & Popcorn",
      category: "Entertainment",
      type: "expense",
      amount: 650,
      date: daysAgo(4),
    },
    {
      id: "tx-10",
      title: "Sneakers Sale Order",
      category: "Shopping",
      type: "expense",
      amount: 1850,
      date: daysAgo(5),
    },
    {
      id: "tx-11",
      title: "Sold Old Textbook Set",
      category: "Side Hustle",
      type: "income",
      amount: 1100,
      date: daysAgo(3),
    },
  ],
  budgets: [
    { category: "Food & Chai", limit: 3500 },
    { category: "Hostel & Bills", limit: 4500 },
    { category: "Transport", limit: 1500 },
    { category: "Shopping", limit: 2000 },
    { category: "Study & Tools", limit: 1200 },
    { category: "Entertainment", limit: 1200 },
    { category: "Savings", limit: 5000 },
  ],
  goals: [
    {
      id: "goal-emergency",
      name: "Emergency Cushion",
      target: 15000,
      current: 6800,
      deadline: monthsAhead(3),
      category: "Safety",
    },
    {
      id: "goal-laptop",
      name: "Upgrade Laptop Fund",
      target: 55000,
      current: 14200,
      deadline: monthsAhead(8),
      category: "Gear",
    },
    {
      id: "goal-invest",
      name: "First Index Fund Corpus",
      target: 10000,
      current: 3500,
      deadline: monthsAhead(4),
      category: "Invest",
    },
    {
      id: "goal-trip",
      name: "Semester Break Trip",
      target: 8000,
      current: 2600,
      deadline: monthsAhead(2),
      category: "Travel",
    },
  ],
  challenges: [
    {
      id: "ch-1",
      title: "No Food-Delivery Weekend",
      description:
        "Skip Zomato/Swiggy for 48 hours and eat mess or homemade meals instead.",
      rewardAmount: 500,
      difficulty: "Easy",
      completed: false,
    },
    {
      id: "ch-2",
      title: "UPI Impulse Audit",
      description:
        "Review your last 15 small UPI payments and cancel one unused subscription.",
      rewardAmount: 300,
      difficulty: "Easy",
      completed: false,
    },
    {
      id: "ch-3",
      title: "Sell One Unused Item",
      description:
        "List an old gadget, book, or desk item on campus groups or OLX.",
      rewardAmount: 800,
      difficulty: "Medium",
      completed: false,
    },
    {
      id: "ch-4",
      title: "24-Hour Checkout Pause",
      description:
        "Wait a full day before buying anything over your daily average spend.",
      rewardAmount: 450,
      difficulty: "Medium",
      completed: false,
    },
    {
      id: "ch-5",
      title: "Pitch 3 Mini Gigs",
      description:
        "Send 3 quick freelance pitches for PPTs, code fixes, notes, or edits.",
      rewardAmount: 1500,
      difficulty: "Stretch",
      completed: false,
    },
    {
      id: "ch-6",
      title: "7-Day Auto-Stash Streak",
      description:
        "Move a small fixed amount aside every morning before opening shopping apps.",
      rewardAmount: 700,
      difficulty: "Stretch",
      completed: false,
    },
  ],
};

export function formatMoney(
  amount: number,
  currency: CurrencyCode,
  compact = false
): string {
  const symbol = currency === "USD" ? "$" : "₹";
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";

  if (compact) {
    if (currency === "INR") {
      if (abs >= 100000) return `${sign}${symbol}${(abs / 100000).toFixed(1)}L`;
      if (abs >= 1000) return `${sign}${symbol}${(abs / 1000).toFixed(1)}k`;
    } else {
      if (abs >= 1000) return `${sign}${symbol}${(abs / 1000).toFixed(1)}k`;
    }
  }

  const locale = currency === "INR" ? "en-IN" : "en-US";
  return `${sign}${symbol}${Math.round(abs).toLocaleString(locale)}`;
}

export function formatShortDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}
