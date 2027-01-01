import { apiClient } from "@/lib/api-client";
import {
  CreateTransactionInput,
  TransactionListResponse,
  TransactionQuery,
  TransactionResponse,
  UpdateTransactionInput,
} from "@/types/transaction";

function ensureSuccess<T extends { success: boolean; message?: string }>(response: T): T {
  if (!response.success) {
    throw new Error(response.message || "Transaction request failed");
  }
  return response;
}

export const transactionService = {
  async getTransactions(query: TransactionQuery): Promise<TransactionListResponse> {
    const response = await apiClient.get<TransactionListResponse>("/transactions", {
      params: query,
    });
    return ensureSuccess(response.data);
  },

  async getTransaction(id: string): Promise<TransactionResponse> {
    const response = await apiClient.get<TransactionResponse>(`/transactions/${id}`);
    return ensureSuccess(response.data);
  },

  async createTransaction(
    input: CreateTransactionInput,
    idempotencyKey?: string,
  ): Promise<TransactionResponse> {
    const response = await apiClient.post<TransactionResponse>(
      "/transactions",
      input,
      idempotencyKey
        ? { headers: { "Idempotency-Key": idempotencyKey } }
        : undefined,
    );
    return ensureSuccess(response.data);
  },

  async updateTransaction(id: string, input: UpdateTransactionInput): Promise<TransactionResponse> {
    const response = await apiClient.put<TransactionResponse>(`/transactions/${id}`, input);
    return ensureSuccess(response.data);
  },

  async deleteTransaction(id: string): Promise<TransactionResponse> {
    const response = await apiClient.delete<TransactionResponse>(`/transactions/${id}`);
    return ensureSuccess(response.data);
  },

  async uploadReceipt(id: string, file: File): Promise<TransactionResponse> {
    const formData = new FormData();
    formData.append("receipt", file);

    const response = await apiClient.put<TransactionResponse>(
      `/transactions/${id}/receipt`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return ensureSuccess(response.data);
  },

  async deleteReceipt(id: string): Promise<TransactionResponse> {
    const response = await apiClient.delete<TransactionResponse>(`/transactions/${id}/receipt`);
    return ensureSuccess(response.data);
  },

  async getReceiptBlob(id: string): Promise<Blob> {
    const response = await apiClient.get<Blob>(`/transactions/${id}/receipt`, {
      responseType: "blob",
    });
    return response.data;
  },
};
