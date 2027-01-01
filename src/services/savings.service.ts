import { apiClient } from '@/lib/api-client';
import {
  CreateTermDepositInput,
  EarlyWithdrawalCalculation,
  SavingsCalculationPreview,
  SettleTermDepositInput,
  TermDeposit,
  TermDepositListResponse,
  UpdateTermDepositInput,
} from '@/types/savings';

export const savingsService = {
  /**
   * Lấy danh sách sổ tiết kiệm kèm thống kê tổng
   */
  async getSavings(params?: {
    status?: string;
    search?: string;
    sortBy?: string;
    order?: string;
    page?: number;
    limit?: number;
  }): Promise<TermDepositListResponse> {
    const response = await apiClient.get<any>('/savings', {
      params,
    });
    const resData = response.data;
    if (resData && typeof resData === 'object' && resData.data && resData.summary) {
      return resData as TermDepositListResponse;
    }
    return resData as TermDepositListResponse;
  },

  /**
   * Xem chi tiết một sổ tiết kiệm
   */
  async getSaving(id: string): Promise<TermDeposit> {
    const response = await apiClient.get<any>(`/savings/${id}`);
    const resData = response.data;
    if (resData && typeof resData === 'object' && resData.data && typeof resData.data === 'object' && 'id' in resData.data) {
      return resData.data as TermDeposit;
    }
    return resData as TermDeposit;
  },

  /**
   * Mở sổ tiết kiệm mới
   */
  async createSaving(input: CreateTermDepositInput, idempotencyKey?: string): Promise<TermDeposit> {
    const response = await apiClient.post<any>(
      '/savings',
      input,
      idempotencyKey
        ? { headers: { 'Idempotency-Key': idempotencyKey } }
        : undefined,
    );
    const resData = response.data;
    if (resData && typeof resData === 'object' && resData.data && typeof resData.data === 'object' && 'id' in resData.data) {
      return resData.data as TermDeposit;
    }
    return resData as TermDeposit;
  },

  /**
   * Cập nhật thông số sổ tiết kiệm
   */
  async updateSaving(id: string, input: UpdateTermDepositInput): Promise<TermDeposit> {
    const response = await apiClient.put<any>(`/savings/${id}`, input);
    const resData = response.data;
    if (resData && typeof resData === 'object' && resData.data && typeof resData.data === 'object' && 'id' in resData.data) {
      return resData.data as TermDeposit;
    }
    return resData as TermDeposit;
  },

  /**
   * Tất toán hoặc rút trước hạn
   */
  async settleSaving(id: string, input: SettleTermDepositInput, idempotencyKey?: string): Promise<TermDeposit> {
    const response = await apiClient.post<any>(
      `/savings/${id}/settle`,
      input,
      idempotencyKey
        ? { headers: { 'Idempotency-Key': idempotencyKey } }
        : undefined,
    );
    const resData = response.data;
    if (resData && typeof resData === 'object' && resData.data && typeof resData.data === 'object' && 'id' in resData.data) {
      return resData.data as TermDeposit;
    }
    return resData as TermDeposit;
  },

  /**
   * Tính toán live trước khi mở sổ (không lưu database)
   */
  async previewSaving(input: {
    principalAmount: string;
    interestRate: string;
    termMonths: number;
    startDate?: string;
  }): Promise<SavingsCalculationPreview> {
    const response = await apiClient.post<any>('/savings/preview', input);
    const resData = response.data;
    if (resData && typeof resData === 'object' && resData.data && typeof resData.data === 'object' && 'estimatedInterest' in resData.data) {
      return resData.data as SavingsCalculationPreview;
    }
    return resData as SavingsCalculationPreview;
  },

  /**
   * Ước tính trước hậu quả rút trước hạn (lãi mất, lãi KKH nhận được)
   */
  async previewEarlyWithdrawal(id: string, date?: string): Promise<EarlyWithdrawalCalculation> {
    const response = await apiClient.get<any>(
      `/savings/${id}/preview-early-withdrawal`,
      { params: { date } },
    );
    const resData = response.data;
    if (resData && typeof resData === 'object' && resData.data && typeof resData.data === 'object' && 'actualInterestReceived' in resData.data) {
      return resData.data as EarlyWithdrawalCalculation;
    }
    return resData as EarlyWithdrawalCalculation;
  },
};
