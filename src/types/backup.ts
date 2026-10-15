export type TransactionTypeEnum = 'INCOME' | 'EXPENSE';
export type BudgetTypeEnum = 'OVERALL' | 'CATEGORY';
export type BudgetPeriodEnum = 'CUSTOM' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';
export type SavingGoalStatusEnum = 'ACTIVE' | 'PAUSED' | 'COMPLETED';

export type WalletResolutionAction = 'MERGE' | 'CREATE_NEW';

export interface WalletResolution {
  oldWalletId: string;
  action: WalletResolutionAction;
  targetWalletId?: string;
  newWalletName?: string;
}

export type BalanceResolutionMode = 'ACCUMULATE' | 'MAINTAIN_CURRENT';

export interface ImportBackupPayload {
  walletResolutions: WalletResolution[];
  balanceMode: BalanceResolutionMode;
  password?: string;
}

export interface BackupPreviewCategoryMatch {
  id: string;
  name: string;
  type: TransactionTypeEnum;
  willMergeWithId: string | null;
  willMergeWithName: string | null;
  isNew: boolean;
}

export interface BackupPreviewWalletItem {
  id: string;
  name: string;
  balance: string;
  currency: string;
  icon?: string | null;
  color?: string | null;
  matchedExistingWalletId?: string | null;
  matchedExistingWalletName?: string | null;
}

export interface BackupPreviewResponse {
  fileVersion: string;
  exportedAt: string;
  isEncrypted: boolean;
  checksum: string;
  isChecksumValid: boolean;
  accountStatus: 'EMPTY' | 'HAS_DATA';
  existingWalletsCount: number;
  existingTransactionsCount: number;
  existingCategoriesCount: number;
  existingWallets: Array<{ id: string; name: string; balance: string; currency: string }>;
  summary: {
    walletsCount: number;
    categoriesCount: number;
    transactionsCount: number;
    transfersCount: number;
    budgetsCount: number;
    savingGoalsCount: number;
  };
  wallets: BackupPreviewWalletItem[];
  categoriesMatching: BackupPreviewCategoryMatch[];
  potentialDuplicatesCount: number;
}

export interface BackupImportResult {
  success: boolean;
  importedCount: {
    wallets: number;
    categories: number;
    transactions: number;
    transfers: number;
    budgets: number;
    savingGoals: number;
    savingContributions: number;
  };
  skippedDuplicates: {
    transactions: number;
    transfers: number;
  };
  balanceMode: BalanceResolutionMode;
  importedAt: string;
}

export interface ExportBackupOptions {
  password?: string;
}
