export type DebtType = 'DEBT_PAYABLE' | 'LOAN_RECEIVABLE';

export type AmortizationMethod = 'REDUCING_BALANCE' | 'FIXED_ANNUITY' | 'INTEREST_ONLY';

export type DebtStatus =
  | 'DRAFT'
  | 'ACTIVE'
  | 'OVERDUE'
  | 'COMPLETED'
  | 'DEFAULTED'
  | 'CANCELLED'
  | 'SETTLED_EARLY';

export type DebtScheduleStatus = 'SCHEDULED' | 'UPCOMING' | 'PAID' | 'OVERDUE' | 'WAIVED';

export interface DebtScheduleItem {
  id: string;
  debtContractId: string;
  userId: string;
  period: number;
  dueDate: string;
  principalDue: number | string;
  interestDue: number | string;
  totalDue: number | string;
  principalPaid: number | string;
  interestPaid: number | string;
  remainingPrincipal: number | string;
  status: DebtScheduleStatus;
  paidDate?: string | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DebtMetrics {
  totalInstallments: number;
  paidInstallments: number;
  progressPercent: number;
  totalPaidPrincipal: number;
  totalPaidInterest: number;
  remainingPrincipal: number;
  nextDueDate: string | null;
  nextDueAmount: number;
}

export interface DebtContract {
  id: string;
  userId: string;
  walletId?: string | null;
  wallet?: {
    id: string;
    name: string;
    currency: string;
    balance?: number | string;
  } | null;
  name: string;
  counterparty: string;
  type: DebtType;
  method: AmortizationMethod;
  status: DebtStatus;
  principal: number | string;
  remainingPrincipal: number | string;
  annualInterestRate: number | string;
  termMonths: number;
  startDate: string;
  endDate?: string | null;
  notes?: string | null;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
  scheduleItems?: DebtScheduleItem[];
  metrics?: DebtMetrics;
}

export interface DebtSummary {
  totalBorrowing: number;
  totalLending: number;
}

export interface DebtListResponse {
  success: boolean;
  message?: string;
  data: DebtContract[];
  items?: DebtContract[];
  summary: DebtSummary;
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  pagination?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface DebtDetailResponse {
  success: boolean;
  message?: string;
  data: DebtContract & {
    metrics: DebtMetrics;
    scheduleItems: DebtScheduleItem[];
  };
}

export interface AmortizationPreviewInstallment {
  period: number;
  dueDate: string;
  principalDue: number;
  interestDue: number;
  totalDue: number;
  remainingPrincipal: number;
}

export interface AmortizationPreviewSummary {
  principal: number;
  totalInterest: number;
  totalPayment: number;
  termMonths: number;
}

export interface AmortizationPreviewData {
  method: AmortizationMethod;
  summary: AmortizationPreviewSummary;
  installments: AmortizationPreviewInstallment[];
}

export interface AmortizationPreviewResponse {
  success: boolean;
  message?: string;
  data: AmortizationPreviewData;
}

export interface PreviewAmortizationInput {
  principal: number;
  annualInterestRate: number;
  termMonths: number;
  startDate: string;
  method: AmortizationMethod;
}

export interface CreateDebtInput {
  name: string;
  counterparty: string;
  type: DebtType;
  method: AmortizationMethod;
  principal: number;
  annualInterestRate: number;
  termMonths: number;
  startDate: string;
  walletId?: string | null;
  notes?: string | null;
}

export interface UpdateDebtInput {
  name?: string;
  counterparty?: string;
  walletId?: string | null;
  notes?: string | null;
}

export interface PayInstallmentInput {
  walletId?: string;
  paidDate?: string;
  notes?: string;
}

export interface EarlySettlementInput {
  walletId?: string;
  paidDate?: string;
  penaltyFee?: number;
  notes?: string;
}

export interface DebtQuery {
  type?: DebtType;
  status?: DebtStatus;
  isArchived?: boolean;
  page?: number;
  limit?: number;
}
