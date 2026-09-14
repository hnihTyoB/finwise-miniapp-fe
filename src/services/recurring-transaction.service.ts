import { apiClient } from "@/lib/api-client";
import {
  ConvertSubscriptionToRecurringInput,
  RecurringTransactionHistoryResponse,
  RecurringTransactionInput,
  RecurringTransactionListResponse,
  RecurringTransactionQuery,
  RecurringTransactionResponse,
  RecurringTransactionSchedule,
  UpdateRecurringTransactionInput,
} from "@/types/recurring-transaction";

function ensureSuccess<T extends { success: boolean; message?: string }>(response: T): T {
  if (!response.success) throw new Error(response.message || "Recurring transaction request failed");
  return response;
}

export const recurringTransactionService = {
  async list(query: RecurringTransactionQuery): Promise<RecurringTransactionListResponse> {
    const response = await apiClient.get<RecurringTransactionListResponse>("/recurring-transactions", { params: query });
    return ensureSuccess(response.data);
  },

  async getById(id: string): Promise<RecurringTransactionResponse<RecurringTransactionSchedule>> {
    const response = await apiClient.get<RecurringTransactionResponse<RecurringTransactionSchedule>>(`/recurring-transactions/${id}`);
    return ensureSuccess(response.data);
  },

  async create(input: RecurringTransactionInput): Promise<RecurringTransactionResponse<RecurringTransactionSchedule>> {
    const response = await apiClient.post<RecurringTransactionResponse<RecurringTransactionSchedule>>("/recurring-transactions", input);
    return ensureSuccess(response.data);
  },

  async update(id: string, input: UpdateRecurringTransactionInput): Promise<RecurringTransactionResponse<RecurringTransactionSchedule>> {
    const response = await apiClient.patch<RecurringTransactionResponse<RecurringTransactionSchedule>>(`/recurring-transactions/${id}`, input);
    return ensureSuccess(response.data);
  },

  async pause(id: string): Promise<RecurringTransactionResponse<RecurringTransactionSchedule>> {
    const response = await apiClient.post<RecurringTransactionResponse<RecurringTransactionSchedule>>(`/recurring-transactions/${id}/pause`);
    return ensureSuccess(response.data);
  },

  async resume(id: string): Promise<RecurringTransactionResponse<RecurringTransactionSchedule>> {
    const response = await apiClient.post<RecurringTransactionResponse<RecurringTransactionSchedule>>(`/recurring-transactions/${id}/resume`);
    return ensureSuccess(response.data);
  },

  async remove(id: string): Promise<RecurringTransactionResponse<{ id: string }>> {
    const response = await apiClient.delete<RecurringTransactionResponse<{ id: string }>>(`/recurring-transactions/${id}`);
    return ensureSuccess(response.data);
  },

  async preview(id: string, count = 6): Promise<RecurringTransactionResponse<{ dates: string[] }>> {
    const response = await apiClient.get<RecurringTransactionResponse<{ dates: string[] }>>(`/recurring-transactions/${id}/preview`, { params: { count } });
    return ensureSuccess(response.data);
  },

  async history(id: string): Promise<RecurringTransactionHistoryResponse> {
    const response = await apiClient.get<RecurringTransactionHistoryResponse>(`/recurring-transactions/${id}/history`, { params: { page: 1, limit: 20 } });
    return ensureSuccess(response.data);
  },

  async convertSubscription(input: ConvertSubscriptionToRecurringInput): Promise<RecurringTransactionResponse<RecurringTransactionSchedule>> {
    const response = await apiClient.post<RecurringTransactionResponse<RecurringTransactionSchedule>>("/subscriptions/convert-to-recurring-transaction", input);
    return ensureSuccess(response.data);
  },
};
