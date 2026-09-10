import { apiClient } from "@/lib/api-client";
import {
  BudgetListResponse,
  BudgetQuery,
  BudgetResponse,
  BudgetSeriesResponse,
  CreateBudgetInput,
  UpdateBudgetInput,
} from "@/types/budget";

function ensureSuccess<T extends { success: boolean; message?: string }>(response: T): T {
  if (!response.success) {
    throw new Error(response.message || "Budget request failed");
  }

  return response;
}

export const budgetService = {
  async getBudgets(query: BudgetQuery): Promise<BudgetListResponse> {
    const response = await apiClient.get<BudgetListResponse>("/budgets", { params: query });
    return ensureSuccess(response.data);
  },

  async getBudget(id: string): Promise<BudgetResponse> {
    const response = await apiClient.get<BudgetResponse>(`/budgets/${id}`);
    return ensureSuccess(response.data);
  },

  async createBudget(input: CreateBudgetInput): Promise<BudgetResponse> {
    const response = await apiClient.post<BudgetResponse>("/budgets", input);
    return ensureSuccess(response.data);
  },

  async updateBudget(id: string, input: UpdateBudgetInput): Promise<BudgetResponse> {
    const response = await apiClient.put<BudgetResponse>(`/budgets/${id}`, input);
    return ensureSuccess(response.data);
  },

  async archiveBudget(id: string): Promise<BudgetResponse> {
    const response = await apiClient.delete<BudgetResponse>(`/budgets/${id}`);
    return ensureSuccess(response.data);
  },

  async restoreBudget(id: string): Promise<BudgetResponse> {
    const response = await apiClient.patch<BudgetResponse>(`/budgets/${id}/restore`);
    return ensureSuccess(response.data);
  },

  async toggleAutoRenew(id: string, autoRenew: boolean): Promise<BudgetResponse> {
    const response = await apiClient.patch<BudgetResponse>(`/budgets/${id}/auto-renew`, { autoRenew });
    return ensureSuccess(response.data);
  },

  async getBudgetSeries(id: string): Promise<BudgetSeriesResponse> {
    const response = await apiClient.get<BudgetSeriesResponse>(`/budgets/${id}/series`);
    return ensureSuccess(response.data);
  },
};
