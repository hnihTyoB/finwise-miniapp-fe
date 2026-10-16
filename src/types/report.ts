export type ReportPeriodPreset = "DAY" | "WEEK" | "MONTH" | "YEAR" | "CUSTOM";

export type ReportGranularity = "AUTO" | "HOUR" | "DAY" | "WEEK" | "MONTH" | "YEAR";

export type ResolvedReportGranularity = Exclude<ReportGranularity, "AUTO">;

export type BudgetPerformanceStatus = "ON_TRACK" | "NEAR_LIMIT" | "EXCEEDED";

export interface ReportQuery {
  period: ReportPeriodPreset;
  dateFrom?: string;
  dateTo?: string;
  walletId?: string;
  currency?: string;
  spendingScope?: "ALL" | "PERSONAL" | "SHARED";
  granularity: ReportGranularity;
}

export interface ReportPeriod {
  preset: ReportPeriodPreset;
  from: string;
  to: string;
  timeZone: "Asia/Ho_Chi_Minh";
  generatedAt: string;
}

export interface MoneyFlow {
  currency: string;
  income: string;
  expense: string;
  netCashFlow: string;
  transactionCount: number;
}

export interface FinancialMetric extends MoneyFlow {
  currentBalance: string;
  savingsRate: string | null;
  expenseToIncomeRatio: string | null;
}

export interface ReportWallet {
  id: string;
  name: string;
  currency: string;
  balance: string;
  isDefault: boolean;
  isArchived: boolean;
}

export interface BudgetTypeSummary {
  currency: string;
  type: "OVERALL" | "CATEGORY";
  budgetCount: number;
  budgetAmount: string;
  spentAmount: string;
  remainingAmount: string;
  usagePercentage: string;
  onTrackCount: number;
  nearLimitCount: number;
  exceededCount: number;
}

export interface SavingGoalCurrencySummary {
  currency: string;
  targetAmount: string;
  savedAmount: string;
  remainingAmount: string;
  contributedInPeriod: string;
  progressPercentage: string;
}

export interface SavingGoalSummary {
  totalGoals: number;
  activeCount: number;
  pausedCount: number;
  completedCount: number;
  byCurrency: SavingGoalCurrencySummary[];
}

export interface FinancialOverview {
  period: ReportPeriod;
  metricsByCurrency: FinancialMetric[];
  wallets: {
    totalWallets: number;
    archivedWallets: number;
    items: ReportWallet[];
  };
  budgets: {
    totalBudgets: number;
    byType: BudgetTypeSummary[];
  };
  savingGoals: SavingGoalSummary;
}

export interface CashFlowBucket {
  from: string;
  to: string;
  metricsByCurrency: MoneyFlow[];
}

export interface CashFlowReport {
  period: ReportPeriod;
  granularity: ResolvedReportGranularity;
  totalsByCurrency: MoneyFlow[];
  series: CashFlowBucket[];
}

export interface SpendingCategory {
  category: {
    id: string;
    name: string;
    icon: string | null;
    color: string | null;
  };
  amount: string;
  percentage: string;
  transactionCount: number;
}

export interface SpendingCategoryCurrency {
  currency: string;
  totalExpense: string;
  transactionCount: number;
  categories: SpendingCategory[];
}

export interface SpendingCategoryReport {
  period: ReportPeriod;
  currencies: SpendingCategoryCurrency[];
}

export interface BudgetPerformanceItem {
  id: string;
  name: string;
  type: "OVERALL" | "CATEGORY";
  currency: string;
  period: string;
  category: SpendingCategory["category"] | null;
  budgetAmount: string;
  spentAmount: string;
  remainingAmount: string;
  usagePercentage: string;
  transactionCount: number;
  status: BudgetPerformanceStatus;
  reportFrom: string;
  reportTo: string;
  budgetFrom: string;
  budgetTo: string;
  isArchived: boolean;
}

export interface BudgetPerformanceReport {
  period: ReportPeriod;
  summary: {
    totalBudgets: number;
    byType: BudgetTypeSummary[];
  };
  budgets: BudgetPerformanceItem[];
}

export interface ReportResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  errors?: unknown[] | null;
}
