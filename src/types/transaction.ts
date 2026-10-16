import { TransactionType } from "./category";
export { TransactionType } from "./category";

export type TransactionSortField =
  | "amount"
  | "date"
  | "description"
  | "createdAt"
  | "updatedAt";

export type SortOrder = "asc" | "desc";

export interface TransactionWallet {
  id: string;
  name: string;
  currency: string;
}

export interface TransactionCategory {
  id: string;
  name: string;
  type: TransactionType;
  icon: string | null;
  color: string | null;
}

export interface Transaction {
  id: string;
  walletId: string;
  categoryId: string;
  amount: string;
  type: TransactionType;
  description: string | null;
  receiptUrl: string | null;
  location: string | null;
  date: string;
  createdAt: string;
  updatedAt: string;
  wallet: TransactionWallet;
  category: TransactionCategory;
  createdBy?: {
    id: string;
    fullName: string | null;
    avatarUrl: string | null;
  } | null;
  isSharedWallet?: boolean;
}

export interface TransactionQuery {
  search?: string;
  walletId?: string;
  categoryId?: string;
  type?: TransactionType;
  spendingScope?: "ALL" | "PERSONAL" | "SHARED";
  dateFrom?: string;
  dateTo?: string;
  minAmount?: string;
  maxAmount?: string;
  sortBy: TransactionSortField;
  order: SortOrder;
  page: number;
  limit: number;
}

export interface CreateTransactionInput {
  walletId: string;
  categoryId: string;
  amount: string;
  type: TransactionType;
  description?: string | null;
  location?: string | null;
  date: string;
}

export interface UpdateTransactionInput {
  walletId?: string;
  categoryId?: string;
  amount?: string;
  type?: TransactionType;
  description?: string | null;
  location?: string | null;
  date?: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface TransactionListResponse {
  success: boolean;
  message?: string;
  data: Transaction[];
  meta: PaginationMeta;
  errors?: unknown[] | null;
}

export interface TransactionResponse {
  success: boolean;
  message?: string;
  data: Transaction;
  errors?: unknown[] | null;
}
