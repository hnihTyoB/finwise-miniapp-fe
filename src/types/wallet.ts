export type WalletSortField = "name" | "balance" | "createdAt" | "updatedAt";

export type SortOrder = "asc" | "desc";

export type WalletType = "STANDARD" | "SAVINGS_ACCOUNT";

export interface Wallet {
  id: string;
  name: string;
  balance: string;
  currency: string;
  type?: WalletType;
  icon: string | null;
  color: string | null;
  description: string | null;
  isDefault: boolean;
  isArchived: boolean;
  isShared?: boolean;
  myRole?: "OWNER" | "MEMBER" | "VIEWER";
  membersSummary?: {
    totalActiveMembers: number;
    members: Array<{
      id: string;
      userId: string;
      role: "OWNER" | "MEMBER" | "VIEWER";
      nickname: string | null;
      user: {
        id: string;
        fullName: string | null;
        avatarUrl: string | null;
      };
    }>;
  };
  termDepositId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WalletQuery {
  includeArchived: boolean;
  type?: WalletType;
  spendingScope?: "ALL" | "PERSONAL" | "SHARED";
  sortBy: WalletSortField;
  order: SortOrder;
  page: number;
  limit: number;
}

export type WalletSearchQuery = Pick<WalletQuery, "includeArchived" | "sortBy" | "order" | "type">;

export interface WalletInput {
  name: string;
  balance?: string;
  currency?: string;
  type?: WalletType;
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
