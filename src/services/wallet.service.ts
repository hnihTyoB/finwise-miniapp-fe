import { apiClient } from "@/lib/api-client";
import {
  UpdateWalletInput,
  WalletInput,
  WalletListResponse,
  WalletQuery,
  WalletResponse,
  WalletSearchQuery,
} from "@/types/wallet";

function ensureSuccess<T extends { success: boolean; message?: string }>(response: T): T {
  if (!response.success) {
    throw new Error(response.message || "Yêu cầu quản lý ví không thành công");
  }

  return response;
}

export const walletService = {
  async getWallets(query: WalletQuery): Promise<WalletListResponse> {
    const response = await apiClient.get<WalletListResponse>("/wallets", {
      params: query,
    });
    return ensureSuccess(response.data);
  },

  async getAllWallets(query: WalletSearchQuery): Promise<WalletListResponse> {
    const firstPage = await this.getWallets({ ...query, page: 1, limit: 100 });
    if (firstPage.meta.totalPages <= 1) {
      return firstPage;
    }

    const remainingPages = await Promise.all(
      Array.from({ length: firstPage.meta.totalPages - 1 }, (_, index) => (
        this.getWallets({ ...query, page: index + 2, limit: 100 })
      )),
    );
    const data = [firstPage, ...remainingPages].reduce(
      (wallets, page) => wallets.concat(page.data),
      firstPage.data.slice(0, 0),
    );

    return {
      ...firstPage,
      data,
      meta: {
        total: firstPage.meta.total,
        page: 1,
        limit: data.length,
        totalPages: data.length > 0 ? 1 : 0,
      },
    };
  },

  async getWallet(id: string): Promise<WalletResponse> {
    const response = await apiClient.get<WalletResponse>(`/wallets/${id}`);
    return ensureSuccess(response.data);
  },

  async createWallet(input: WalletInput): Promise<WalletResponse> {
    const response = await apiClient.post<WalletResponse>("/wallets", input);
    return ensureSuccess(response.data);
  },

  async updateWallet(id: string, input: UpdateWalletInput): Promise<WalletResponse> {
    const response = await apiClient.put<WalletResponse>(`/wallets/${id}`, input);
    return ensureSuccess(response.data);
  },

  async setDefault(id: string): Promise<WalletResponse> {
    const response = await apiClient.patch<WalletResponse>(`/wallets/${id}/default`);
    return ensureSuccess(response.data);
  },

  async archiveWallet(id: string): Promise<WalletResponse> {
    const response = await apiClient.delete<WalletResponse>(`/wallets/${id}`);
    return ensureSuccess(response.data);
  },

  async restoreWallet(id: string): Promise<WalletResponse> {
    const response = await apiClient.patch<WalletResponse>(`/wallets/${id}/restore`);
    return ensureSuccess(response.data);
  },
};
