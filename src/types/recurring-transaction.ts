import { TransactionType } from "./category";

export type RecurringTransactionFrequency = "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";
export type RecurringTransactionMissedRunPolicy = "SKIP" | "CATCH_UP";
export type RecurringTransactionOccurrenceStatus = "POSTED" | "FAILED";

export interface RecurringTransactionSchedule {
  id: string;
  walletId: string;
  categoryId: string;
  amount: string;
  type: TransactionType;
  description: string | null;
  location: string | null;
  frequency: RecurringTransactionFrequency;
  repeatInterval: number;
  anchorDate: string;
  endDate: string | null;
  nextRunAt: string | null;
  missedRunPolicy: RecurringTransactionMissedRunPolicy;
  lastRunAt: string | null;
  remindDaysBefore?: number | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  wallet: { id: string; name: string; currency: string; isArchived: boolean };
  category: {
    id: string;
    name: string;
    type: TransactionType;
    icon: string | null;
    color: string | null;
    isArchived: boolean;
  };
}

export interface RecurringTransactionInput {
  walletId: string;
  categoryId: string;
  amount: string;
  type: TransactionType;
  description?: string | null;
  location?: string | null;
  frequency: RecurringTransactionFrequency;
  repeatInterval: number;
  anchorDate: string;
  endDate?: string | null;
  remindDaysBefore?: number | null;
  missedRunPolicy: RecurringTransactionMissedRunPolicy;
  isActive?: boolean;
}

export type UpdateRecurringTransactionInput = Partial<Omit<RecurringTransactionInput, "isActive">>;

export interface RecurringTransactionQuery {
  isActive?: boolean;
  page: number;
  limit: number;
}

export interface RecurringTransactionOccurrence {
  id: string;
  scheduledFor: string;
  status: RecurringTransactionOccurrenceStatus;
  transactionId: string | null;
  failureCode: string | null;
  failureMessage: string | null;
  attemptCount: number;
  createdAt: string;
  updatedAt: string;
  transaction: {
    id: string;
    amount: string;
    type: TransactionType;
    date: string;
  } | null;
}

export interface ConvertSubscriptionToRecurringInput {
  merchantName: string;
  walletId: string;
  categoryId: string;
  amount: string;
  frequency: RecurringTransactionFrequency;
  nextExpectedAt: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface RecurringTransactionResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export interface RecurringTransactionListResponse extends RecurringTransactionResponse<RecurringTransactionSchedule[]> {
  meta: PaginationMeta;
}

export interface RecurringTransactionHistoryResponse extends RecurringTransactionResponse<RecurringTransactionOccurrence[]> {
  meta: PaginationMeta;
}
