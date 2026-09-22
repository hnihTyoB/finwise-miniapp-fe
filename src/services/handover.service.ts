import { apiClient } from "@/lib/api-client";
import {
  ClaimHandoverRequest,
  ClaimHandoverResponse,
  ConfirmHandoverRequest,
  ConfirmHandoverResponse,
  HandoverResultResponse,
  HandoverStatusResponse,
  InitiateHandoverResponse,
} from "@/types/handover";

export const handoverService = {
  /**
   * Bước 1: Máy A tạo phiên chuyển giao, nhận về mã QR, mã PIN và TTL 15 phút
   */
  async initiate(): Promise<InitiateHandoverResponse> {
    const response = await apiClient.post<{ success: boolean; data: InitiateHandoverResponse }>(
      "/handover/initiate",
      {},
    );
    return response.data.data;
  },

  /**
   * Máy A truy vấn trạng thái phiên chuyển giao (Polling)
   */
  async getStatus(): Promise<HandoverStatusResponse> {
    const response = await apiClient.get<{ success: boolean; data: HandoverStatusResponse }>(
      "/handover/status",
    );
    return response.data.data;
  },

  /**
   * Bước 2: Máy B quét QR hoặc nhập mã PIN 6 số để kết nối với máy A
   */
  async claim(dto: ClaimHandoverRequest): Promise<ClaimHandoverResponse> {
    const response = await apiClient.post<{
      success: boolean;
      message: string;
      data: ClaimHandoverResponse;
    }>("/handover/claim", dto);
    return response.data.data;
  },

  /**
   * Bước 3: Máy A xác nhận mã OTP để ký duyệt lệnh chuyển giao quyền sở hữu nguyên tử
   */
  async confirm(dto: ConfirmHandoverRequest): Promise<ConfirmHandoverResponse> {
    const response = await apiClient.post<{
      success: boolean;
      message: string;
      data: ConfirmHandoverResponse;
    }>("/handover/confirm", dto);
    return response.data.data;
  },

  /**
   * Bước 4: Máy B truy vấn kết quả chuyển giao
   */
  async getResult(handoverToken: string): Promise<HandoverResultResponse> {
    const response = await apiClient.get<{ success: boolean; data: HandoverResultResponse }>(
      `/handover/result/${encodeURIComponent(handoverToken)}`,
    );
    return response.data.data;
  },

  /**
   * Hủy phiên chuyển giao trước khi xác nhận
   */
  async cancel(handoverToken?: string): Promise<void> {
    await apiClient.post("/handover/cancel", { handoverToken });
  },
};
