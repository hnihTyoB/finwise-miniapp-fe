import { apiClient } from "@/lib/api-client";
import {
  CreateTransferInput,
  TransferListResponse,
  TransferQuery,
  TransferResponse,
} from "@/types/transfer";

function ensureSuccess<T extends { success: boolean; message?: string }>(response: T): T {
  if (!response.success) {
    throw new Error(response.message || "Transfer request failed");
  }

  return response;
}

export const transferService = {
  async getTransfers(query: TransferQuery): Promise<TransferListResponse> {
    const response = await apiClient.get<TransferListResponse>("/transfers", {
      params: query,
    });
    return ensureSuccess(response.data);
  },

  async createTransfer(
    input: CreateTransferInput,
    idempotencyKey?: string,
  ): Promise<TransferResponse> {
    const response = await apiClient.post<TransferResponse>(
      "/transfers",
      input,
      idempotencyKey
        ? { headers: { "Idempotency-Key": idempotencyKey } }
        : undefined,
    );
    return ensureSuccess(response.data);
  },

  async deleteTransfer(id: string): Promise<TransferResponse> {
    const response = await apiClient.delete<TransferResponse>(`/transfers/${id}`);
    return ensureSuccess(response.data);
  },
};
