import { apiClient } from "@/lib/api-client";
import {
  CreateSavingGoalInput,
  DeleteSavingContributionResponse,
  SavingContributionInput,
  SavingContributionListResponse,
  SavingContributionMutationResponse,
  SavingContributionQuery,
  SavingGoalListResponse,
  SavingGoalQuery,
  SavingGoalResponse,
  UpdateSavingContributionInput,
  UpdateSavingGoalInput,
} from "@/types/saving-goal";

function ensureSuccess<T extends { success: boolean; message?: string }>(response: T): T {
  if (!response.success) {
    throw new Error(response.message || "Saving goal request failed");
  }
  return response;
}

export const savingGoalService = {
  async getGoals(query: SavingGoalQuery): Promise<SavingGoalListResponse> {
    const response = await apiClient.get<SavingGoalListResponse>("/saving-goals", { params: query });
    return ensureSuccess(response.data);
  },

  async getGoal(id: string): Promise<SavingGoalResponse> {
    const response = await apiClient.get<SavingGoalResponse>(`/saving-goals/${id}`);
    return ensureSuccess(response.data);
  },

  async createGoal(input: CreateSavingGoalInput): Promise<SavingGoalResponse> {
    const response = await apiClient.post<SavingGoalResponse>("/saving-goals", input);
    return ensureSuccess(response.data);
  },

  async updateGoal(id: string, input: UpdateSavingGoalInput): Promise<SavingGoalResponse> {
    const response = await apiClient.put<SavingGoalResponse>(`/saving-goals/${id}`, input);
    return ensureSuccess(response.data);
  },

  async archiveGoal(id: string): Promise<SavingGoalResponse> {
    const response = await apiClient.delete<SavingGoalResponse>(`/saving-goals/${id}`);
    return ensureSuccess(response.data);
  },

  async restoreGoal(id: string): Promise<SavingGoalResponse> {
    const response = await apiClient.patch<SavingGoalResponse>(`/saving-goals/${id}/restore`);
    return ensureSuccess(response.data);
  },

  async getContributions(id: string, query: SavingContributionQuery): Promise<SavingContributionListResponse> {
    const response = await apiClient.get<SavingContributionListResponse>(`/saving-goals/${id}/contributions`, { params: query });
    return ensureSuccess(response.data);
  },

  async createContribution(
    id: string,
    input: SavingContributionInput,
    idempotencyKey?: string,
  ): Promise<SavingContributionMutationResponse> {
    const response = await apiClient.post<SavingContributionMutationResponse>(
      `/saving-goals/${id}/contributions`,
      input,
      idempotencyKey
        ? { headers: { "Idempotency-Key": idempotencyKey } }
        : undefined,
    );
    return ensureSuccess(response.data);
  },

  async updateContribution(id: string, contributionId: string, input: UpdateSavingContributionInput): Promise<SavingContributionMutationResponse> {
    const response = await apiClient.put<SavingContributionMutationResponse>(`/saving-goals/${id}/contributions/${contributionId}`, input);
    return ensureSuccess(response.data);
  },

  async deleteContribution(id: string, contributionId: string): Promise<DeleteSavingContributionResponse> {
    const response = await apiClient.delete<DeleteSavingContributionResponse>(`/saving-goals/${id}/contributions/${contributionId}`);
    return ensureSuccess(response.data);
  },
};
