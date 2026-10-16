import { apiClient } from "@/lib/api-client";
import {
  AcceptInvitationInput,
  CreateInvitationInput,
  InvitationPreview,
  SharedWalletAnalytics,
  UpdateMemberInput,
  WalletInvitation,
  WalletMember,
} from "@/types/shared-wallet";

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  errors?: unknown[] | null;
}

function ensureSuccess<T extends { success: boolean; message?: string }>(response: T): T {
  if (!response.success) {
    throw new Error(response.message || "Shared wallet request failed");
  }
  return response;
}

export const sharedWalletService = {
  async createInvitation(
    walletId: string,
    input?: CreateInvitationInput,
  ): Promise<ApiResponse<WalletInvitation>> {
    const response = await apiClient.post<ApiResponse<WalletInvitation>>(
      `/wallets/${walletId}/invitations`,
      input || {},
    );
    return ensureSuccess(response.data);
  },

  async getInvitations(walletId: string): Promise<ApiResponse<WalletInvitation[]>> {
    const response = await apiClient.get<ApiResponse<WalletInvitation[]>>(
      `/wallets/${walletId}/invitations`,
    );
    return ensureSuccess(response.data);
  },

  async cancelInvitation(
    walletId: string,
    inviteId: string,
  ): Promise<ApiResponse<{ id: string }>> {
    const response = await apiClient.delete<ApiResponse<{ id: string }>>(
      `/wallets/${walletId}/invitations/${inviteId}`,
    );
    return ensureSuccess(response.data);
  },

  async previewInvitation(code: string): Promise<ApiResponse<InvitationPreview>> {
    const response = await apiClient.get<ApiResponse<InvitationPreview>>(
      `/wallets/invitations/preview/${encodeURIComponent(code)}`,
    );
    return ensureSuccess(response.data);
  },

  async acceptInvitation(
    input: AcceptInvitationInput,
  ): Promise<ApiResponse<WalletMember>> {
    const response = await apiClient.post<ApiResponse<WalletMember>>(
      "/wallets/invitations/accept",
      input,
    );
    return ensureSuccess(response.data);
  },

  async getMembers(walletId: string): Promise<ApiResponse<WalletMember[]>> {
    const response = await apiClient.get<ApiResponse<WalletMember[]>>(
      `/wallets/${walletId}/members`,
    );
    return ensureSuccess(response.data);
  },

  async updateMember(
    walletId: string,
    memberId: string,
    input: UpdateMemberInput,
  ): Promise<ApiResponse<WalletMember>> {
    const response = await apiClient.put<ApiResponse<WalletMember>>(
      `/wallets/${walletId}/members/${memberId}`,
      input,
    );
    return ensureSuccess(response.data);
  },

  async removeMember(
    walletId: string,
    memberId: string,
  ): Promise<ApiResponse<{ id: string }>> {
    const response = await apiClient.delete<ApiResponse<{ id: string }>>(
      `/wallets/${walletId}/members/${memberId}`,
    );
    return ensureSuccess(response.data);
  },

  async leaveWallet(walletId: string): Promise<ApiResponse<{ id: string }>> {
    const response = await apiClient.post<ApiResponse<{ id: string }>>(
      `/wallets/${walletId}/members/leave`,
    );
    return ensureSuccess(response.data);
  },

  async getAnalytics(
    walletId: string,
    query?: { from?: string; to?: string },
  ): Promise<ApiResponse<SharedWalletAnalytics>> {
    const response = await apiClient.get<ApiResponse<SharedWalletAnalytics>>(
      `/wallets/${walletId}/analytics`,
      { params: query },
    );
    return ensureSuccess(response.data);
  },
};
