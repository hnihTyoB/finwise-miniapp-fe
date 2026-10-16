import { PaginationMeta } from "./wallet";

export type BudgetType = "OVERALL" | "CATEGORY";

export type BudgetPeriod = "CUSTOM" | "WEEKLY" | "MONTHLY" | "YEARLY";

export type BudgetRolloverMode =
  | "RESET"
  | "ROLLOVER_SURPLUS"
  | "ROLLOVER_DEFICIT"
  | "ROLLOVER_NET";

export type BudgetTimeStatus = "UPCOMING" | "ACTIVE" | "ENDED";

export type BudgetUsageStatus = "ON_TRACK" | "NEAR_LIMIT" | "EXCEEDED";

export type BudgetSortField =
  | "name"
  | "amount"
  | "startDate"
  | "endDate"
  | "createdAt"
  | "updatedAt";

export type BudgetSortOrder = "asc" | "desc";

export interface BudgetCategory {
  id: string;
  name: string;
  type: "EXPENSE";
  icon: string | null;
  color: string | null;
}

export interface BudgetUsage {
  spentAmount: string;
  remainingAmount: string;
  usagePercentage: string;
  transactionCount: number;
  lastTransactionAt: string | null;
  timeStatus: BudgetTimeStatus;
  status: BudgetUsageStatus;
}

export interface Budget {
  id: string;
  name: string;
  amount: string;
  currency: string;
  type: BudgetType;
  period: BudgetPeriod;
  categoryId: string | null;
  walletId?: string | null;
  startDate: string;
  endDate: string;
  alertThreshold: string;
  isArchived: boolean;
  isRecurring: boolean;
  autoRenew: boolean;
  recurrenceGroupId: string | null;
  rolloverMode: BudgetRolloverMode;
  rolloverAmount: string;
  autoRenewUntil: string | null;
  renewedAt: string | null;
  parentBudgetId: string | null;
  createdAt: string;
  updatedAt: string;
  category: BudgetCategory | null;
  usage: BudgetUsage;
}

export interface BudgetQuery {
  search?: string;
  type?: BudgetType;
  period?: BudgetPeriod;
  currency?: string;
  categoryId?: string;
  walletId?: string;
  activeAt?: string;
  includeArchived: boolean;
  isRecurring?: boolean;
  sortBy: BudgetSortField;
  order: BudgetSortOrder;
  page: number;
  limit: number;
}

export interface CreateBudgetInput {
  name: string;
  amount: string;
  currency: string;
  type: BudgetType;
  period: BudgetPeriod;
  categoryId?: string | null;
  walletId?: string | null;
  startDate: string;
  endDate?: string;
  alertThreshold: string;
  isRecurring?: boolean;
  autoRenew?: boolean;
  rolloverMode?: BudgetRolloverMode;
  autoRenewUntil?: string | null;
}

export type UpdateBudgetInput = Partial<CreateBudgetInput>;

export interface BudgetListResponse {
  success: boolean;
  message?: string;
  data: Budget[];
  meta: PaginationMeta;
  errors?: unknown[] | null;
}

export interface BudgetResponse {
  success: boolean;
  message?: string;
  data: Budget;
  errors?: unknown[] | null;
}

export interface BudgetSeriesResponse {
  success: boolean;
  message?: string;
  data: Budget[];
  errors?: unknown[] | null;
}
