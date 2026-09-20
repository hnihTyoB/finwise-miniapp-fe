export type StatementExportFormat = 'XLSX' | 'PDF' | 'CSV';
export type StatementJobStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

export interface CreateStatementExportDto {
  walletId?: string;
  dateFrom: string; // YYYY-MM-DD
  dateTo: string;   // YYYY-MM-DD
  format: StatementExportFormat;
  password?: string;
  passwordHint?: string;
}

export interface StatementJobItem {
  jobId: string;
  userId: string;
  walletId: string | null;
  format: StatementExportFormat;
  status: StatementJobStatus;
  dateFrom: string;
  dateTo: string;
  isPasswordProtected: boolean;
  passwordHint: string | null;
  downloadUrl: string | null;
  fileSize: number | null;
  recordCount: number | null;
  expiresAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  checkStatusUrl: string;
}

export interface StatementHistoryResponse {
  success: boolean;
  data: StatementJobItem[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface StatementVerifyResponse {
  isValid: boolean;
  verificationCode: string;
  userName: string | null;
  walletName: string | null;
  period: string;
  recordCount: number | null;
  issuedAt: string | null;
  status: StatementJobStatus;
}
