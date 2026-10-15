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
    const response = await apiClient.get<TermDepositListResponse>('/savings', {
      params,
    });
    return response.data;
  },

  /**
   * Xem chi tiết một sổ tiết kiệm
   */
  async getSaving(id: string): Promise<TermDeposit> {
    const response = await apiClient.get<TermDeposit>(`/savings/${id}`);
    return response.data;
  },

  /**
   * Mở sổ tiết kiệm mới
   */
  async createSaving(input: CreateTermDepositInput): Promise<TermDeposit> {
    const response = await apiClient.post<TermDeposit>('/savings', input);
    return response.data;
  },

  /**
   * Cập nhật thông số sổ tiết kiệm
   */
  async updateSaving(id: string, input: UpdateTermDepositInput): Promise<TermDeposit> {
    const response = await apiClient.put<TermDeposit>(`/savings/${id}`, input);
    return response.data;
  },

  /**
   * Tất toán hoặc rút trước hạn
   */
  async settleSaving(id: string, input: SettleTermDepositInput): Promise<TermDeposit> {
    const response = await apiClient.post<TermDeposit>(`/savings/${id}/settle`, input);
    return response.data;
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
    const response = await apiClient.post<SavingsCalculationPreview>('/savings/preview', input);
    return response.data;
  },

  /**
   * Ước tính trước hậu quả rút trước hạn (lãi mất, lãi KKH nhận được)
   */
  async previewEarlyWithdrawal(id: string, date?: string): Promise<EarlyWithdrawalCalculation> {
    const response = await apiClient.get<EarlyWithdrawalCalculation>(
      `/savings/${id}/preview-early-withdrawal`,
      { params: { date } },
    );
    return response.data;
  },
};
