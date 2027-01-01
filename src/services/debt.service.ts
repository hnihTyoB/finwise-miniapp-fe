import { apiClient } from "@/lib/api-client";
import {
  AmortizationPreviewResponse,
  CreateDebtInput,
  DebtDetailResponse,
  DebtListResponse,
  DebtQuery,
  EarlySettlementInput,
  PayInstallmentInput,
  PreviewAmortizationInput,
  UpdateDebtInput,
} from "@/types/debt";

function ensureSuccess<T extends { success: boolean; message?: string }>(response: T): T {
  if (!response.success) {
    throw new Error(response.message || "Yêu cầu xử lý khoản nợ thất bại");
  }
  return response;
}

export const debtService = {
  /**
   * Tính toán và trả về bảng lịch trả nợ dự kiến (không lưu database)
   */
  async previewAmortization(input: PreviewAmortizationInput): Promise<AmortizationPreviewResponse> {
    const response = await apiClient.post<AmortizationPreviewResponse>("/debts/preview", input);
    return ensureSuccess(response.data);
  },

  /**
   * Lấy danh sách hợp đồng nợ kèm tổng quan tài chính
   */
  async getDebts(query: DebtQuery): Promise<DebtListResponse> {
    const response = await apiClient.get<DebtListResponse>("/debts", {
      params: query,
    });
    const resData = response.data;
    const items = resData.data ?? resData.items ?? [];
    const meta = resData.meta ?? resData.pagination ?? {
      total: items.length,
      page: query.page || 1,
      limit: query.limit || 20,
      totalPages: Math.ceil(items.length / (query.limit || 20)),
    };
    return ensureSuccess({
      ...resData,
      data: items,
      items,
      meta,
    });
  },

  /**
   * Xem chi tiết một hợp đồng nợ kèm tiến độ và toàn bộ bảng lịch trả nợ
   */
  async getDebt(id: string): Promise<DebtDetailResponse> {
    const response = await apiClient.get<DebtDetailResponse>(`/debts/${id}`);
    return ensureSuccess(response.data);
  },

  /**
   * Tạo hợp đồng nợ / cho vay mới và tự động sinh toàn bộ kỳ hạn
   */
  async createDebt(input: CreateDebtInput): Promise<DebtDetailResponse> {
    const response = await apiClient.post<DebtDetailResponse>("/debts", input);
    return ensureSuccess(response.data);
  },

  /**
   * Cập nhật thông tin mô tả, đối tác hoặc ví thanh toán
   */
  async updateDebt(id: string, input: UpdateDebtInput): Promise<DebtDetailResponse> {
    const response = await apiClient.put<DebtDetailResponse>(`/debts/${id}`, input);
    return ensureSuccess(response.data);
  },

  /**
   * Lưu trữ (Soft-delete) khoản nợ
   */
  async archiveDebt(id: string): Promise<{ success: boolean; message: string }> {
    const response = await apiClient.delete<{ success: boolean; message: string }>(`/debts/${id}`);
    return ensureSuccess(response.data);
  },

  /**
   * Thanh toán nguyên tử một kỳ hạn (Trừ ví, giảm nợ gốc, hạch toán lãi P&L)
   */
  async payInstallment(
    id: string,
    period: number,
    input: PayInstallmentInput = {},
    idempotencyKey?: string,
  ): Promise<{ success: boolean; message: string; data: Record<string, unknown> }> {
    const response = await apiClient.post<{ success: boolean; message: string; data: Record<string, unknown> }>(
      `/debts/${id}/installments/${period}/pay`,
      input,
      idempotencyKey
        ? { headers: { "Idempotency-Key": idempotencyKey } }
        : undefined,
    );
    return ensureSuccess(response.data);
  },

  /**
   * Tất toán hợp đồng trước hạn (Miễn lãi tương lai, hoàn tất hợp đồng)
   */
  async settleEarly(
    id: string,
    input: EarlySettlementInput = {},
    idempotencyKey?: string,
  ): Promise<{ success: boolean; message: string; data: Record<string, unknown> }> {
    const response = await apiClient.post<{ success: boolean; message: string; data: Record<string, unknown> }>(
      `/debts/${id}/settle-early`,
      input,
      idempotencyKey
        ? { headers: { "Idempotency-Key": idempotencyKey } }
        : undefined,
    );
    return ensureSuccess(response.data);
  },
};
