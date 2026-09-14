export type WalletSortField = "name" | "balance" | "createdAt" | "updatedAt";

export type SortOrder = "asc" | "desc";

export interface Wallet {
  id: string;
  name: string;
  balance: string;
  currency: string;
  icon: string | null;
  color: string | null;
  description: string | null;
  isDefault: boolean;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WalletQuery {
  includeArchived: boolean;
  sortBy: WalletSortField;
  order: SortOrder;
  page: number;
  limit: number;
}

export type WalletSearchQuery = Pick<WalletQuery, "includeArchived" | "sortBy" | "order">;

export interface WalletInput {
  name: string;
  balance?: string;
  currency?: string;
  icon?: string | null;
  color?: string | null;
  description?: string | null;
  isDefault?: boolean;
}

export type UpdateWalletInput = Omit<WalletInput, "isDefault">;

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface WalletListResponse {
  success: boolean;
  message?: string;
  data: Wallet[];
  meta: PaginationMeta;
  errors?: unknown[] | null;
}

export interface WalletResponse {
  success: boolean;
  message?: string;
  data: Wallet;
  errors?: unknown[] | null;
}
