export type TransferSortField = "amount" | "transferredAt" | "createdAt";

export type TransferSortOrder = "asc" | "desc";

export interface TransferWallet {
  id: string;
  name: string;
  currency: string;
  icon: string | null;
  color: string | null;
}

export interface Transfer {
  id: string;
  sourceWalletId: string;
  destinationWalletId: string;
  amount: string;
  note: string | null;
  transferredAt: string;
  createdAt: string;
  updatedAt: string;
  sourceWallet: TransferWallet;
  destinationWallet: TransferWallet;
}

export interface TransferQuery {
  search?: string;
  walletId?: string;
  dateFrom?: string;
  dateTo?: string;
  sortBy: TransferSortField;
  order: TransferSortOrder;
  page: number;
  limit: number;
}

export interface CreateTransferInput {
  sourceWalletId: string;
  destinationWalletId: string;
  amount: string;
  note?: string | null;
  transferredAt: string;
}

export interface TransferPaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface TransferListResponse {
  success: boolean;
  message?: string;
  data: Transfer[];
  meta: TransferPaginationMeta;
  errors?: unknown[] | null;
}

export interface TransferResponse {
  success: boolean;
  message?: string;
  data: Transfer;
  errors?: unknown[] | null;
}
