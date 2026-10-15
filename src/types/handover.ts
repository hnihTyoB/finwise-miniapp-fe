export type HandoverStatus =
  | 'PENDING_CLAIM'
  | 'CLAIMED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'EXPIRED';

export interface TransferredRecordCounts {
  wallets: number;
  categories: number;
  transactions: number;
  transfers: number;
  budgets: number;
  savingGoals: number;
  recurringSchedules: number;
  reminders: number;
}

export interface InitiateHandoverResponse {
  handoverToken: string;
  signature: string;
  pinCode: string;
  expiresIn: number;
  expiresAt: string;
  qrPayload: string;
  qrDataUrl?: string;
}

export interface HandoverStatusResponse {
  handoverToken: string;
  status: HandoverStatus;
  pinCode: string;
  expiresIn: number;
  targetUserId?: string | null;
  targetUserName?: string | null;
  otpPrompt?: string;
  otpCodeDev?: string;
  sourceUserEmailMasked?: string;
}

export interface ClaimHandoverRequest {
  handoverToken?: string;
  signature?: string;
  pinCode?: string;
}

export interface ClaimHandoverResponse {
  handoverToken: string;
  sourceUserName: string;
  status: HandoverStatus;
}

export interface ConfirmHandoverRequest {
  handoverToken: string;
  otp: string;
}

export interface ConfirmHandoverResponse {
  status: HandoverStatus;
  targetUserId: string;
  targetUserName: string;
  transferredRecords: TransferredRecordCounts;
}

export interface HandoverResultResponse {
  handoverToken: string;
  status: HandoverStatus;
  sourceUserName?: string | null;
  completedAt?: string;
  transferredRecords?: TransferredRecordCounts;
}
