export type TermDepositStatus = 'ACTIVE' | 'MATURED' | 'SETTLED' | 'EARLY_WITHDRAWN';

export type TermDepositRolloverMethod =
  | 'ROLLOVER_ALL'
  | 'ROLLOVER_PRINCIPAL'
  | 'SETTLE_TO_WALLET';

export interface AccruedInterestCalculation {
  elapsedDays: number;
  totalDays: number;
  progressPercentage: number;
  accruedInterest: string;
  remainingDays: number;
}

export interface TermDepositRolloverLog {
  id: string;
  cycleNumber: number;
  startDate: string;
  endDate: string;
  principal: string;
  interestEarned: string;
  actionTaken: TermDepositRolloverMethod;
  createdAt: string;
}

export interface TermDeposit {
  id: string;
  userId: string;
  walletId: string;
  walletName: string;
  bankName: string;
  accountNumber: string | null;
  principalAmount: string;
  interestRate: string;
  termMonths: number;
  startDate: string;
  maturityDate: string;
  rolloverMethod: TermDepositRolloverMethod;
  targetWalletId: string | null;
  targetWalletName: string | null;
  status: TermDepositStatus;
  estimatedInterest: string;
  actualInterest: string | null;
  nonTermRate: string;
  settledAt: string | null;
  rolloverCount: number;
  lastRolloverAt: string | null;
  isReminderSentT3: boolean;
  isReminderSentT0: boolean;
  notes: string | null;
  color: string | null;
  icon: string | null;
  createdAt: string;
  updatedAt: string;
  accrued: AccruedInterestCalculation;
  isDueSoon: boolean;
  rolloverLogs?: TermDepositRolloverLog[];
}

export interface SavingsSummary {
  totalPrincipal: string;
  totalAccruedInterest: string;
  totalEstimatedInterest: string;
  activeCount: number;
  maturedCount: number;
  settledCount: number;
  dueSoonCount: number;
}

export interface TermDepositListResponse {
  data: TermDeposit[];
  summary: SavingsSummary;
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface CreateTermDepositInput {
  name: string;
  bankName: string;
  accountNumber?: string;
  principalAmount: string;
  interestRate: string;
  termMonths: number;
  startDate?: string;
  rolloverMethod?: TermDepositRolloverMethod;
  targetWalletId?: string;
  sourceWalletId?: string;
  nonTermRate?: string;
  notes?: string;
  color?: string;
  icon?: string;
}

export interface UpdateTermDepositInput {
  name?: string;
  bankName?: string;
  accountNumber?: string | null;
  interestRate?: string;
  rolloverMethod?: TermDepositRolloverMethod;
  targetWalletId?: string | null;
  nonTermRate?: string;
  notes?: string | null;
  color?: string;
  icon?: string;
}

export interface SettleTermDepositInput {
  targetWalletId: string;
  settlementDate?: string;
  isEarlyWithdrawal?: boolean;
  notes?: string;
}

export interface SavingsCalculationPreview {
  principalAmount: string;
  interestRate: string;
  termMonths: number;
  startDate: string;
  maturityDate: string;
  actualDays: number;
  estimatedInterest: string;
  totalAtMaturity: string;
}

export interface EarlyWithdrawalCalculation {
  principalAmount: string;
  startDate: string;
  withdrawalDate: string;
  actualDays: number;
  nonTermRate: string;
  estimatedTermInterest: string;
  actualInterestReceived: string;
  interestLost: string;
  totalReceived: string;
}
